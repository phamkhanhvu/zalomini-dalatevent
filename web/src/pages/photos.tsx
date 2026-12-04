import React, { FC, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { DATA_URL } from "../data/store";
import { Album, AlbumFaces, AlbumIndex, downloadUrl, findMatches, Match, thumbUrl, viewUrl } from "../utils/faces";
import { openUrl } from "../utils/device";
import { CONTACT_EMAIL, mailto } from "../utils/contact";
import { track } from "../platform/stats";
import { isEn, tr } from "../i18n";

// Mô hình nhận diện khuôn mặt nằm cùng gói web (thư mục models/), tải khi khách bắt đầu tìm
const MODELS = "models/";

type FaceApi = typeof import("@vladmandic/face-api");
let api: Promise<FaceApi> | null = null;
function loadFaceApi(): Promise<FaceApi> {
  if (!api)
    api = import("@vladmandic/face-api").then(async (f) => {
      await f.nets.ssdMobilenetv1.loadFromUri(MODELS);
      await f.nets.faceLandmark68Net.loadFromUri(MODELS);
      await f.nets.faceRecognitionNet.loadFromUri(MODELS);
      return f;
    });
  api.catch(() => (api = null));
  return api;
}

const fetchJson = <T,>(name: string): Promise<T> =>
  fetch(DATA_URL + name, { cache: "no-cache" }).then((r) => {
    if (!r.ok) throw new Error(name + " " + r.status);
    return r.json() as Promise<T>;
  });

const dateText = (d: string) => (d ? d.slice(8, 10) + "." + d.slice(5, 7) + "." + d.slice(0, 4) : "");

/** Đọc ảnh khách chọn, thu nhỏ còn cạnh dài 1024 điểm ảnh cho nhanh (chỉ trên máy) */
async function readImage(file: File): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, 1024 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally {
    URL.revokeObjectURL(url);
  }
}

type Step = "pick" | "work" | "done";

const PhotosPage: FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [albums, setAlbums] = useState<Album[] | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    fetchJson<AlbumIndex>("photos/index.json")
      .then((d) => setAlbums(d.albums || []))
      .catch(() => setAlbums([]));
  }, []);
  const album = albums?.find((a) => a.id === id);

  const [agree, setAgree] = useState(false);
  const [step, setStep] = useState<Step>("pick");
  const [status, setStatus] = useState("");
  const [matches, setMatches] = useState<Match[]>([]);
  const camRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    setStep("pick");
    setMatches([]);
    setErr("");
  }, [id]);

  const run = async (file?: File) => {
    if (!file || !album) return;
    setErr("");
    setStep("work");
    try {
      setStatus(tr("Đang chuẩn bị bộ nhận diện (lần đầu mất vài giây)…", "Preparing face matching (a few seconds the first time)…"));
      const [f, faces] = await Promise.all([loadFaceApi(), fetchJson<AlbumFaces>("photos/" + album.id + ".json")]);
      setStatus(tr("Đang tìm khuôn mặt của bạn…", "Finding your face…"));
      const canvas = await readImage(file);
      const det = await f.detectAllFaces(canvas, new f.SsdMobilenetv1Options({ minConfidence: 0.5 })).withFaceLandmarks().withFaceDescriptors();
      if (!det.length) {
        setErr(tr("Chưa thấy khuôn mặt rõ trong ảnh. Hãy chụp chính diện, đủ sáng, không đeo kính râm hay khẩu trang.", "No clear face found. Take a front-facing photo in good light, without sunglasses or a mask."));
        setStep("pick");
        return;
      }
      // nhiều người trong ảnh: lấy khuôn mặt to nhất (thường là người chụp selfie)
      const me = det.sort((a, b) => b.detection.box.area - a.detection.box.area)[0];
      setStatus(tr(`Đang so với ${album.count} ảnh…`, `Comparing with ${album.count} photos…`));
      const r = findMatches(faces.photos, [me.descriptor]);
      setMatches(r);
      setStep("done");
      track("photo_find", album.id + ":" + r.length);
    } catch {
      setErr(tr("Chưa tìm được, có thể do mạng yếu. Bạn thử lại nhé.", "Couldn't search, maybe a weak connection. Please try again."));
      setStep("pick");
    }
  };

  if (!id)
    return (
      <div className="scroll page">
        <header className="top">
          <p className="eyebrow">{tr("Ảnh sự kiện", "Event photos")}</p>
          <h1 className="h1">{tr("Tìm ảnh ", "Find photos ")}<em>{tr("có bạn", "of you")}</em></h1>
          <p className="muted">{tr("Chọn sự kiện bạn đã tham gia, chụp một tấm selfie, DalatEvent tìm giúp những ảnh có mặt bạn để tải về. Ảnh selfie chỉ xử lý trên máy bạn, không gửi đi đâu.", "Pick an event you attended, take a selfie and DalatEvent finds the photos you appear in, ready to download. Your selfie is processed on your device only and never uploaded.")}</p>
        </header>
        <section className="sec">
          {albums === null && <p className="muted">{tr("Đang tải…", "Loading…")}</p>}
          {albums?.length === 0 && <p className="muted">{tr("Chưa có album nào. Sau mỗi sự kiện, ảnh sẽ được đưa lên đây.", "No albums yet. Photos are added here after each event.")}</p>}
          <ul className="ph-albums">
            {albums?.map((a) => (
              <li key={a.id}>
                <button type="button" className="ph-album" onClick={() => navigate("/tim-anh/" + a.id)}>
                  {a.cover && <img src={thumbUrl(a.cover, 400)} alt="" loading="lazy" />}
                  <span>
                    <b>{(isEn() && a.title_en) || a.title}</b>
                    <i>{[dateText(a.date), (isEn() && a.place_en) || a.place, tr(`${a.count} ảnh`, `${a.count} photos`)].filter(Boolean).join(" · ")}</i>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    );

  if (albums && !album)
    return (
      <div className="scroll page">
        <header className="top">
          <h1 className="h1">{tr("Không tìm thấy album", "Album not found")}</h1>
          <button type="button" className="btn btn-line" onClick={() => navigate("/tim-anh")}>{tr("Xem các album", "See albums")}</button>
        </header>
      </div>
    );

  const sure = matches.filter((m) => m.sure);
  const maybe = matches.filter((m) => !m.sure);
  const Grid: FC<{ list: Match[] }> = ({ list }) => (
    <ul className="ph-grid">
      {list.map((m) => (
        <li key={m.photo.id}>
          <button type="button" className="ph-thumb" onClick={() => openUrl(viewUrl(m.photo.id))} aria-label={tr("Xem ảnh lớn", "View full photo")}>
            <img src={thumbUrl(m.photo.id, 500)} alt="" loading="lazy" />
          </button>
          <button type="button" className="ph-dl" onClick={() => { track("photo_dl", album!.id); openUrl(downloadUrl(m.photo.id)); }}>{tr("Tải về", "Download")}</button>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="scroll page">
      <header className="top">
        <button type="button" className="link-inline" onClick={() => navigate("/tim-anh")}>← {tr("Các album", "Albums")}</button>
        <p className="eyebrow">{album ? [dateText(album.date), (isEn() && album.place_en) || album.place].filter(Boolean).join(" · ") : ""}</p>
        <h1 className="h1">{album ? (isEn() && album.title_en) || album.title : tr("Đang tải…", "Loading…")}</h1>
        {album && <p className="muted">{tr(`${album.count} ảnh`, `${album.count} photos`)}{album.folder && <> · <button type="button" className="link-inline" onClick={() => openUrl(album.folder)}>{tr("Xem cả thư mục", "Open the whole folder")}</button></>}</p>}
      </header>

      {album && step !== "done" && (
        <section className="sec ph-find">
          <h2 className="h2">{tr("Tìm ảnh có mặt bạn", "Find photos of you")}</h2>
          <label className="ph-agree">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span>{tr("Tôi đồng ý dùng ảnh khuôn mặt của mình để tìm ảnh. Ảnh chỉ xử lý trên máy này, không lưu và không gửi đi.", "I agree to use a photo of my face to search. It's processed on this device only, never stored or uploaded.")}</span>
          </label>
          <input ref={camRef} type="file" accept="image/*" capture="user" hidden onChange={(e) => { run(e.target.files?.[0]); e.target.value = ""; }} />
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { run(e.target.files?.[0]); e.target.value = ""; }} />
          <div className="ph-acts">
            <button type="button" className="btn btn-ink btn-wide" disabled={!agree || step === "work"} onClick={() => camRef.current?.click()}>📸 {tr("Chụp selfie", "Take a selfie")}</button>
            <button type="button" className="btn btn-line btn-wide" disabled={!agree || step === "work"} onClick={() => fileRef.current?.click()}>{tr("Chọn ảnh có sẵn", "Choose a photo")}</button>
          </div>
          <p className="muted small">{tr("Mẹo: ảnh chính diện, đủ sáng, rõ mặt, không đeo kính râm hay khẩu trang sẽ cho kết quả tốt nhất.", "Tip: a clear, well-lit, front-facing photo without sunglasses or a mask works best.")}</p>
          {step === "work" && <p className="ph-status" role="status">{status}</p>}
          {err && <p className="ph-err" role="alert">{err}</p>}
        </section>
      )}

      {album && step === "done" && (
        <section className="sec">
          {matches.length === 0 ? (
            <p className="muted">{tr("Chưa thấy ảnh nào có bạn trong album này. Thử một ảnh selfie khác rõ hơn, hoặc xem cả thư mục.", "No photos of you found in this album. Try a clearer selfie, or open the whole folder.")}</p>
          ) : (
            <>
              {sure.length > 0 && <h2 className="h2">{tr(`${sure.length} ảnh có bạn`, `${sure.length} photos of you`)}</h2>}
              <Grid list={sure} />
              {maybe.length > 0 && <h2 className="h2">{tr(`Có thể là bạn (${maybe.length})`, `Might be you (${maybe.length})`)}</h2>}
              <Grid list={maybe} />
            </>
          )}
          <div className="ph-acts">
            <button type="button" className="btn btn-line" onClick={() => { setStep("pick"); setMatches([]); }}>{tr("Tìm lại bằng ảnh khác", "Search with another photo")}</button>
          </div>
        </section>
      )}

      <section className="sec">
        <p className="muted small">
          {tr("Bạn có ảnh trong album và muốn gỡ? ", "Want a photo of you removed? ")}
          {CONTACT_EMAIL ? (
            <button type="button" className="link-inline" onClick={() => openUrl(mailto(tr("Yêu cầu gỡ ảnh", "Photo removal request") + (album ? " – " + album.title : ""), tr("Link ảnh cần gỡ:\n", "Link of the photo to remove:\n")))}>{tr("Gửi yêu cầu", "Send a request")}</button>
          ) : (
            tr("Liên hệ DalatEvent.", "Contact DalatEvent.")
          )}
        </p>
      </section>
    </div>
  );
};

export default PhotosPage;
