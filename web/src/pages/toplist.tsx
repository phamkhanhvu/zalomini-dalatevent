import React, { FC, useEffect, useMemo, useState } from "react";
import { track } from "../platform/stats";
import { RateStars, RatingBadge } from "../components/stars";
import { loadRatings, mostRated, rankScore } from "../platform/ratings";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { loadToplist, nearest, TopDoc, TopPlace, topImage } from "../data/toplist";
import { distanceKm, LatLng } from "../utils/geo";
import { fold } from "../utils/search";
import { mapsUrl, openUrl } from "../utils/device";
import { isEn, tr } from "../i18n";
import { shareCard, shareCardMessage } from "../utils/share-card";
import { ratingOf } from "../platform/ratings";
import { useSnackbar } from "../ui";
import { PillTabs, SlideList } from "../components/pill-tabs";
import { TilePager } from "../components/tile-pager";

// Vị trí chỉ giữ trong bộ nhớ của trang, không lưu và không gửi đi
let myPos: LatLng | null = null;

const kmText = (km: number) => (km < 1 ? Math.round(km * 1000) + " m" : (km < 10 ? km.toFixed(1) : Math.round(km)) + " km");

function useToplist() {
  const [doc, setDoc] = useState<TopDoc | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    let live = true;
    loadToplist()
      .then((d) => live && setDoc(d))
      .catch(() => live && setErr(true));
    return () => {
      live = false;
    };
  }, []);
  return { doc, err };
}

function useLocate() {
  const [pos, setPos] = useState<LatLng | null>(myPos);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const locate = () => {
    if (!("geolocation" in navigator)) {
      setMsg(tr("Thiết bị không hỗ trợ định vị.", "This device can't share location."));
      return;
    }
    setBusy(true);
    setMsg("");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setBusy(false);
        myPos = { lat: p.coords.latitude, lng: p.coords.longitude };
        setPos(myPos);
      },
      (e) => {
        setBusy(false);
        setMsg(e.code === 1 ? tr("Bạn chưa cho phép định vị.", "Location not allowed.") : tr("Chưa lấy được vị trí, hãy thử lại.", "Couldn't get your location, try again."));
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  };
  return { pos, busy, msg, locate };
}

const PlaceCard: FC<{ p: TopPlace; km: number | null; listName?: string; focus?: boolean }> = ({ p, km, listName, focus }) => {
  const [open, setOpen] = useState(false);
  const { openSnackbar } = useSnackbar();
  const img = topImage(p);
  const desc = (isEn() && p.desc_en) || p.desc;
  const near = nearest(p, myPos, distanceKm).at;
  const where = near ? near.lat + "," + near.lng : p.name + ", " + p.address;
  return (
    <li className={"tl-place" + (focus ? " tl-focus" : "")} ref={focus ? (el) => { if (el && !el.dataset.seen) { el.dataset.seen = "1"; setTimeout(() => el.scrollIntoView({ block: "center", behavior: "smooth" }), 120); } } : undefined}>
      {img && <img className="tl-img" src={img} alt="" loading="lazy" onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = "none")} />}
      <div className="tl-body">
        <div className="tl-head">
          <b>{p.name}</b>
          {km !== null && <i>{kmText(km)}</i>}
        </div>
        <RatingBadge id={p.id} />
        {listName && <span className="tl-tag">{listName}</span>}
        {p.branches?.length ? (
          <ul className="tl-branches">
            {p.branches.map((b) => (
              <li key={b.name}>
                <span><b>{isEn() && b.name_en ? b.name_en : b.name}</b><br />{b.address}</span>
                <button type="button" className="link-inline" onClick={() => { track("place_dir", p.id); openUrl(mapsUrl(b.lat + "," + b.lng)); }}>{tr("Chỉ đường", "Directions")}</button>
              </li>
            ))}
          </ul>
        ) : (
          p.address && <p className="tl-addr">{p.address}</p>
        )}
        {desc && (
          <p className={"tl-desc" + (open ? " is-open" : "")} onClick={() => setOpen(!open)}>
            {desc}
          </p>
        )}
        <RateStars id={p.id} />
        <div className="tl-acts">
          <button type="button" className="btn btn-ink" onClick={() => { track("place_dir", p.id); openUrl(mapsUrl(where)); }}>{tr("Chỉ đường", "Directions")}</button>
          {p.clip && <button type="button" className="btn btn-line" onClick={() => { track("place_clip", p.id); openUrl(p.clip); }}>{tr("Xem clip", "Watch clip")}</button>}
          <button
            type="button"
            className="btn btn-line"
            onClick={async () => {
              track("place_share", p.id);
              const link = "https://dalatevent.com/#/top-list/" + p.list + "?p=" + encodeURIComponent(p.id);
              const rt = ratingOf(p.id);
              const r = await shareCard(
                { kicker: tr("Top list Đà Lạt", "Da Lat top list") + (listName ? " · " + listName : ""), title: p.name, image: img || undefined, badge: rt ? "★ " + rt.avg.toFixed(1).replace(".", tr(",", ".")) + " · " + rt.count + tr(" lượt", "") : undefined, lines: [p.address ? "📍 " + p.address : "", ((isEn() && p.desc_en) || p.desc || "").slice(0, 160)], link, name: "dalatevent-" + p.id },
                tr(`${p.name} — trong Top list Đà Lạt của DalatEvent: ${link}`, `${p.name} — on DalatEvent's Da Lat top list: ${link}`),
              );
              const msg = shareCardMessage(r, tr);
              if (msg) openSnackbar({ text: msg, duration: 2600 });
            }}
          >
            {tr("Chia sẻ", "Share")}
          </button>
        </div>
      </div>
    </li>
  );
};

/** Nổi bật: 5 địa điểm được chấm cao nhất (tính cả số lượt chấm) */
const TopRated: FC<{ doc: TopDoc; listName: Record<string, string> }> = ({ doc, listName }) => {
  const navigate = useNavigate();
  const [ids, setIds] = useState<{ id: string; avg: number; count: number }[] | null>(null);
  useEffect(() => {
    let live = true;
    mostRated().then((rows) => {
      if (!live) return;
      const known = new Set(doc.places.map((p) => p.id));
      setIds(
        rows
          .filter((x) => known.has(x.id))
          .sort((a, b) => rankScore(b.r) - rankScore(a.r) || b.r.count - a.r.count)
          .slice(0, 5)
          .map((x) => ({ id: x.id, avg: x.r.avg, count: x.r.count })),
      );
    });
    return () => {
      live = false;
    };
  }, [doc]);
  if (!ids || !ids.length) return null;
  const byId = new Map(doc.places.map((p) => [p.id, p]));
  return (
    <section className="tl-hot" aria-label={tr("Nổi bật", "Top rated")}>
      <div className="tl-hot-head">
        <b>{tr("Nổi bật", "Top rated")}</b>
        <i>{tr("Được khách chấm sao cao nhất", "Highest rated by visitors")}</i>
      </div>
      <ol className="tl-hot-row">
        {ids.map((x, i) => {
          const p = byId.get(x.id)!;
          const img = topImage(p);
          return (
            <li key={x.id}>
              <button type="button" className="tl-hot-card" onClick={() => { track("toplist_hot", p.id); navigate("/top-list/" + p.list + "?p=" + encodeURIComponent(p.id)); }}>
                <span className="tl-hot-pic">
                  {img ? <img src={img} alt="" loading="lazy" onError={(e) => ((e.currentTarget as HTMLImageElement).style.visibility = "hidden")} /> : null}
                  <span className="tl-hot-rank">{i + 1}</span>
                </span>
                <b>{p.name}</b>
                <span className="tl-hot-meta">
                  <span className="tl-hot-star">★ {x.avg.toFixed(1).replace(".", tr(",", "."))}</span> · {x.count}{tr(" lượt", x.count === 1 ? " rating" : " ratings")}
                </span>
                <i>{listName[p.list] || ""}</i>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
};

const NearButton: FC<{ loc: ReturnType<typeof useLocate> }> = ({ loc }) => (
  <div className="tl-near">
    <button type="button" className={"fb" + (loc.pos ? " on" : "")} onClick={loc.locate} disabled={loc.busy}>
      {loc.busy ? tr("Đang lấy vị trí…", "Locating…") : loc.pos ? tr("Đang xếp theo gần tôi", "Sorted by distance") : tr("Xếp theo gần tôi", "Sort by distance")}
    </button>
    {loc.msg && <span className="muted small">{loc.msg}</span>}
  </div>
);

/** Trang tổng: chọn nhóm, chọn danh sách, hoặc tìm theo tên quán */
export const ToplistPage: FC = () => {
  const navigate = useNavigate();
  const { doc, err } = useToplist();
  const [group, setGroup] = useState("all");
  const [q, setQ] = useState("");
  const loc = useLocate();
  const en = isEn();

  const listName = useMemo(() => {
    const m: Record<string, string> = {};
    (doc?.lists || []).forEach((l) => (m[l.id] = en ? l.name_en : l.name));
    return m;
  }, [doc, en]);

  const found = useMemo(() => {
    const f = fold(q.trim());
    if (!doc || f.length < 2) return null;
    const hits = doc.places.filter((p) => fold(p.name + " " + p.address + " " + (listName[p.list] || "")).includes(f));
    const withKm = hits.map((p) => ({ p, km: nearest(p, loc.pos, distanceKm).km }));
    if (loc.pos) withKm.sort((a, b) => (a.km ?? 999) - (b.km ?? 999));
    return withKm.slice(0, 60);
  }, [doc, q, loc.pos, listName]);

  const lists = (doc?.lists || []).filter((l) => group === "all" || l.group === group);
  const tabs = useMemo(() => [{ id: "all", label: tr("Tất cả", "All") }, ...(doc?.groups || []).map((g) => ({ id: g.id, label: en ? g.name_en : g.name }))], [doc, en]);
  // Ảnh thật của các địa điểm trong nhóm đang chọn, 6 ảnh mỗi trang
  const tiles = useMemo(() => {
    if (!doc) return [];
    const inGroup = new Set(lists.map((l) => l.id));
    return doc.places
      .filter((p) => inGroup.has(p.list) && topImage(p))
      .map((p) => ({ key: p.id, title: p.name, sub: listName[p.list] || "", img: topImage(p), onOpen: () => navigate("/top-list/" + p.list + "?p=" + encodeURIComponent(p.id)) }));
  }, [doc, group, listName]);

  return (
    <div className="scroll page">
      <header className="top">
        <p className="eyebrow">{tr("Top list Đà Lạt", "Da Lat top lists")}</p>
        <h1 className="h1">{doc ? doc.places.length.toLocaleString(en ? "en" : "vi") : "…"}{tr(" địa điểm, ", " places, ")}<em>{doc ? doc.lists.length : "…"}{tr(" chủ đề", " topics")}</em></h1>
        <p className="muted">{tr("Săn mây, cafe, quán ngon, chỗ ở, chỗ chơi… do đội Sense Group đi và chọn lọc.", "Cloud hunting, cafés, food, stays and things to do, picked by the Sense Group team.")}</p>
        <label className="search-field tl-search">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("Tìm quán, món, địa điểm…", "Search places, dishes…")} />
        </label>
        {doc && (
          <PillTabs tabs={tabs} value={group} onChange={setGroup} label={tr("Lọc theo nhóm", "Filter by group")} panelId={found ? undefined : "tl-panel"} idPrefix="tl" />
        )}
      </header>
      <section className="sec">
        {!doc && !err && <p className="muted">{tr("Đang tải danh sách…", "Loading…")}</p>}
        {err && <p className="muted">{tr("Chưa tải được danh sách. Hãy kiểm tra mạng rồi thử lại.", "Couldn't load the lists. Check your connection and try again.")}</p>}
        {found && (
          <>
            <NearButton loc={loc} />
            <p className="muted small">{found.length ? found.length + tr(" kết quả", " results") : tr("Không thấy địa điểm phù hợp.", "No matching places.")}</p>
            <ul className="tl-places" ref={() => loadRatings(found.map((x) => x.p.id))}>{found.map(({ p, km }) => <PlaceCard key={p.id} p={p} km={km} listName={listName[p.list]} />)}</ul>
          </>
        )}
        {doc && !found && <TopRated doc={doc} listName={listName} />}
        {doc && !found && (
          <SlideList
            index={Math.max(0, tabs.findIndex((t) => t.id === group))}
            className="tl-lists"
            id="tl-panel"
            labelledBy={"tl-tab-" + group}
            rows={lists.map((l) => ({
              key: l.id,
              node: (
                <button type="button" className="tl-list" onClick={() => navigate("/top-list/" + l.id)}>
                  <b>{en ? l.name_en : l.name}</b>
                  <i>{l.count}{tr(" địa điểm", l.count === 1 ? " place" : " places")}</i>
                </button>
              ),
            }))}
          />
        )}
        {doc && !found && (
          <TilePager
            tiles={tiles}
            kicker={tr("Xem nhanh bằng ảnh", "Browse by photo")}
            title={group === "all" ? tr("Tất cả địa điểm", "All places") : tabs.find((t) => t.id === group)?.label || ""}
            label={tr("Ảnh các địa điểm trong Top list", "Photos of Top list places")}
          />
        )}
      </section>
    </div>
  );
};

/** Một danh sách theo chủ đề */
export const ToplistDetailPage: FC = () => {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const focusId = sp.get("p") || "";
  const navigate = useNavigate();
  const { doc, err } = useToplist();
  const loc = useLocate();
  const en = isEn();
  const list = doc?.lists.find((l) => l.id === id);
  const items = useMemo(() => {
    const ps = (doc?.places || []).filter((p) => p.list === id).map((p) => ({ p, km: nearest(p, loc.pos, distanceKm).km }));
    if (loc.pos) ps.sort((a, b) => (a.km ?? 999) - (b.km ?? 999));
    return ps;
  }, [doc, id, loc.pos]);
  const group = doc?.groups.find((g) => g.id === list?.group);

  return (
    <div className="scroll page">
      <header className="top">
        <button type="button" className="acc-switch link-left" onClick={() => navigate("/top-list")}>← {tr("Tất cả top list", "All top lists")}</button>
        <p className="eyebrow">{group ? (en ? group.name_en : group.name) : tr("Top list Đà Lạt", "Da Lat top lists")}</p>
        <h1 className="h1">{list ? (en ? list.name_en : list.name) : "…"}</h1>
        {list && <p className="muted">{list.count}{tr(" địa điểm do đội Sense Group chọn lọc.", " places picked by the Sense Group team.")}</p>}
        {list && <NearButton loc={loc} />}
      </header>
      <section className="sec">
        {!doc && !err && <p className="muted">{tr("Đang tải danh sách…", "Loading…")}</p>}
        {err && <p className="muted">{tr("Chưa tải được danh sách. Hãy kiểm tra mạng rồi thử lại.", "Couldn't load the lists. Check your connection and try again.")}</p>}
        {doc && !list && <p className="muted">{tr("Không tìm thấy danh sách này.", "List not found.")}</p>}
        <ul className="tl-places" ref={() => loadRatings(items.map((x) => x.p.id))}>{items.map(({ p, km }) => <PlaceCard key={p.id} p={p} km={km} focus={p.id === focusId} />)}</ul>
      </section>
    </div>
  );
};
