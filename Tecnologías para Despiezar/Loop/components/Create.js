"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { store, sessionMedia, useStore } from "@/lib/store";
import { trendingHashtags } from "@/lib/catalog";
import { CloseIcon, FlipIcon, TimerIcon, UploadIcon, NoteIcon, BackIcon } from "./icons";
import { api, showToast } from "./ui";

const MAX_SEC = 60;
const MAX_BYTES = 200 * 1024 * 1024;

function pickMime() {
  if (typeof MediaRecorder === "undefined") return "";
  for (const t of ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"]) {
    if (MediaRecorder.isTypeSupported(t)) return t;
  }
  return "";
}

// Grab a small poster frame so the post still has a thumbnail after the object URL dies.
function capturePoster(video) {
  try {
    const w = 180;
    const h = 320;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    const vw = video.videoWidth || w;
    const vh = video.videoHeight || h;
    const scale = Math.max(w / vw, h / vh);
    ctx.fillStyle = "#1F1F1F";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(video, (w - vw * scale) / 2, (h - vh * scale) / 2, vw * scale, vh * scale);
    return c.toDataURL("image/jpeg", 0.7);
  } catch {
    return null;
  }
}

export default function Create() {
  const router = useRouter();
  const { profile } = useStore();
  const previewRef = useRef(null);
  const reviewRef = useRef(null);
  const streamRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const fileRef = useRef(null);
  const tickRef = useRef(null);

  const [step, setStep] = useState("camera"); // camera | countdown | recording | review | details
  const [facing, setFacing] = useState("user");
  const [timerOn, setTimerOn] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [camError, setCamError] = useState(null);
  const [clip, setClip] = useState(null); // { url, blob, source, durationSec }
  const [caption, setCaption] = useState("");
  const [posting, setPosting] = useState(false);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  // Camera preview while on the camera step.
  useEffect(() => {
    if (step !== "camera" && step !== "countdown" && step !== "recording") return;
    if (streamRef.current) return;
    let cancelled = false;
    if (!navigator.mediaDevices?.getUserMedia) {
      Promise.resolve().then(() => setCamError("This browser has no camera API. Upload a video instead."));
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: facing, width: { ideal: 720 }, height: { ideal: 1280 } }, audio: true })
      .then((stream) => {
        if (cancelled) return stream.getTracks().forEach((t) => t.stop());
        streamRef.current = stream;
        setCamError(null);
        if (previewRef.current) {
          previewRef.current.srcObject = stream;
          previewRef.current.play().catch(() => {});
        }
      })
      .catch((err) => !cancelled && setCamError(err?.name === "NotAllowedError" ? "Camera permission denied. You can still upload a video." : "No camera found. Upload a video instead."));
    return () => {
      cancelled = true;
    };
  }, [step, facing]);

  useEffect(() => () => {
    stopStream();
    clearInterval(tickRef.current);
  }, [stopStream]);

  const flip = () => {
    stopStream();
    setFacing((f) => (f === "user" ? "environment" : "user"));
  };

  const beginRecording = () => {
    const stream = streamRef.current;
    if (!stream) return;
    const mimeType = pickMime();
    let rec;
    try {
      rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    } catch {
      showToast("Recording is not supported in this browser");
      return;
    }
    chunksRef.current = [];
    rec.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
    rec.onstop = () => {
      clearInterval(tickRef.current);
      const blob = new Blob(chunksRef.current, { type: rec.mimeType || "video/webm" });
      const url = URL.createObjectURL(blob);
      const started = rec.__started || Date.now();
      stopStream();
      setClip({ url, blob, source: "camera", durationSec: Math.round((Date.now() - started) / 1000) });
      setStep("review");
    };
    rec.__started = Date.now();
    rec.start(250);
    recorderRef.current = rec;
    setElapsed(0);
    setStep("recording");
    tickRef.current = setInterval(() => {
      const s = (Date.now() - rec.__started) / 1000;
      setElapsed(s);
      if (s >= MAX_SEC) rec.state === "recording" && rec.stop();
    }, 100);
  };

  const onRecordPress = () => {
    if (step === "recording") {
      recorderRef.current?.state === "recording" && recorderRef.current.stop();
      return;
    }
    if (!streamRef.current) return;
    if (timerOn) {
      setStep("countdown");
      let n = 3;
      setCountdown(n);
      const t = setInterval(() => {
        n -= 1;
        setCountdown(n);
        if (n <= 0) {
          clearInterval(t);
          beginRecording();
        }
      }, 1000);
    } else beginRecording();
  };

  const onFile = (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!f.type.startsWith("video/")) return showToast("Choose a video file");
    if (f.size > MAX_BYTES) return showToast("Max 200 MB in this demo");
    stopStream();
    setClip({ url: URL.createObjectURL(f), blob: f, source: "upload", durationSec: 0, name: f.name });
    setStep("review");
  };

  const discard = () => {
    if (clip) URL.revokeObjectURL(clip.url);
    setClip(null);
    setCaption("");
    setStep("camera");
  };

  const post = async () => {
    if (!clip || posting) return;
    setPosting(true);
    const v = reviewRef.current;
    const poster = v ? capturePoster(v) : null;
    const durationSec = clip.durationSec || Math.round(v?.duration || 0) || 0;
    try {
      const meta = await api("/api/posts", {
        method: "POST",
        body: { caption, durationSec, source: clip.source, sizeBytes: clip.blob.size },
      });
      sessionMedia.set(meta.id, clip.url);
      store.set((s) => ({
        posts: [{ ...meta, poster }, ...s.posts],
      }));
      showToast("Posted. Video plays during this session only.");
      router.push("/profile?tab=posts");
    } catch {
      showToast("Upload failed. Try again.");
      setPosting(false);
    }
  };

  const tags = trendingHashtags().slice(0, 6);
  const pct = Math.min(100, (elapsed / MAX_SEC) * 100);

  if (step === "review" || step === "details") {
    return (
      <div className="absolute inset-0 flex flex-col bg-black">
        <div className="h-11 shrink-0" />
        <div className="flex h-12 shrink-0 items-center justify-between px-2">
          <button onClick={step === "details" ? () => setStep("review") : discard} aria-label="Back" className="grid h-10 w-10 place-items-center">
            <BackIcon size={22} />
          </button>
          <p className="text-[16px] font-semibold">{step === "review" ? "Preview" : "Post"}</p>
          <span className="w-10" />
        </div>
        {step === "review" ? (
          <>
            <div className="relative mx-3 min-h-0 flex-1 overflow-hidden rounded-xl bg-[#1F1F1F]">
              <video ref={reviewRef} src={clip.url} autoPlay loop playsInline muted={false} controls className="h-full w-full object-contain" />
            </div>
            <div className="flex shrink-0 gap-3 p-4">
              <button onClick={discard} className="h-11 flex-1 rounded-[4px] bg-[#2A2A2A] text-[15px] font-semibold">
                Retake
              </button>
              <button onClick={() => setStep("details")} className="h-11 flex-1 rounded-[4px] bg-[#FE2C55] text-[15px] font-semibold">
                Next
              </button>
            </div>
          </>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4">
            <div className="flex gap-3">
              <textarea
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                maxLength={2200}
                rows={5}
                autoFocus
                placeholder="Describe your video... add #hashtags"
                aria-label="Caption"
                className="min-w-0 flex-1 resize-none bg-transparent text-[15px] leading-6 text-white outline-none placeholder:text-[#8A8A8A]"
              />
              <div className="relative h-[150px] w-[100px] shrink-0 overflow-hidden rounded-lg bg-[#1F1F1F]">
                <video ref={reviewRef} src={clip.url} autoPlay loop muted playsInline className="h-full w-full object-cover" />
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {tags.map((t) => (
                <button key={t.tag} onClick={() => setCaption((c) => `${c}${c && !c.endsWith(" ") ? " " : ""}#${t.tag} `)} className="rounded-full bg-[#1F1F1F] px-3 py-1 text-[13px] font-semibold">
                  #{t.tag}
                </button>
              ))}
            </div>
            <dl className="mt-5 divide-y divide-[#1F1F1F] border-y border-[#1F1F1F] text-[14px]">
              <div className="flex justify-between py-3"><dt className="text-[#8A8A8A]">Posting as</dt><dd>@{profile.handle}</dd></div>
              <div className="flex justify-between py-3"><dt className="text-[#8A8A8A]">Sound</dt><dd className="flex items-center gap-1.5"><NoteIcon size={12} /> original sound · {profile.handle}</dd></div>
              <div className="flex justify-between py-3"><dt className="text-[#8A8A8A]">Source</dt><dd>{clip.source === "camera" ? "Recorded with camera" : clip.name}</dd></div>
              <div className="flex justify-between py-3"><dt className="text-[#8A8A8A]">Size</dt><dd>{(clip.blob.size / 1024 / 1024).toFixed(1)} MB</dd></div>
            </dl>
            <p className="mt-4 rounded-lg bg-[#1F1F1F] p-3 text-[12px] leading-5 text-[#8A8A8A]">
              Demo note: your video never leaves this browser. It is kept as an object URL for this session only, so it stops playing after a reload. The caption and a poster frame are saved on this device; the server stores post metadata in memory.
            </p>
            <div className="mt-auto flex gap-3 py-4">
              <button onClick={discard} className="h-11 flex-1 rounded-[4px] bg-[#2A2A2A] text-[15px] font-semibold">Discard</button>
              <button onClick={post} disabled={posting} className="h-11 flex-1 rounded-[4px] bg-[#FE2C55] text-[15px] font-semibold disabled:opacity-60">
                {posting ? "Posting..." : "Post"}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#111]">
      <video ref={previewRef} muted playsInline autoPlay className={`absolute inset-0 h-full w-full object-cover ${facing === "user" ? "-scale-x-100" : ""}`} />
      {camError && (
        <div className="absolute inset-0 grid place-items-center px-10 text-center">
          <div>
            <p className="text-[15px] font-semibold">{camError}</p>
            <button onClick={() => fileRef.current?.click()} className="mt-4 h-10 rounded-[4px] bg-[#FE2C55] px-5 text-[14px] font-semibold">Upload video</button>
          </div>
        </div>
      )}
      {step === "recording" && (
        <div className="absolute inset-x-3 top-12 z-10 h-1 overflow-hidden rounded-full bg-white/25">
          <div className="h-full bg-[#FE2C55]" style={{ width: `${pct}%` }} />
        </div>
      )}
      <div className="absolute inset-x-0 top-14 z-10 flex items-center justify-between px-3">
        <Link href="/" aria-label="Close" className="grid h-10 w-10 place-items-center text-white">
          <CloseIcon size={24} />
        </Link>
        <span className="flex items-center gap-1.5 rounded-full bg-black/40 px-3 py-1.5 text-[13px] font-semibold backdrop-blur">
          <NoteIcon size={13} /> {step === "recording" ? `${elapsed.toFixed(1)}s / ${MAX_SEC}s` : "Add sound"}
        </span>
        <span className="w-10" />
      </div>
      <div className="absolute right-3 top-28 z-10 flex flex-col items-center gap-5 text-[11px] font-semibold">
        <button onClick={flip} disabled={step === "recording"} className="flex flex-col items-center gap-1 disabled:opacity-40">
          <FlipIcon size={26} /> Flip
        </button>
        <button onClick={() => setTimerOn((t) => !t)} aria-pressed={timerOn} className={`flex flex-col items-center gap-1 ${timerOn ? "text-[#25F4EE]" : ""}`}>
          <TimerIcon size={26} /> {timerOn ? "3s" : "Timer"}
        </button>
      </div>
      {step === "countdown" && (
        <div className="absolute inset-0 z-20 grid place-items-center text-[96px] font-bold drop-shadow-lg">{countdown}</div>
      )}
      <div className="absolute inset-x-0 bottom-10 z-10 flex items-center justify-around px-6">
        <button onClick={() => fileRef.current?.click()} className="flex w-16 flex-col items-center gap-1 text-[12px] font-semibold" disabled={step === "recording"}>
          <span className="grid h-10 w-10 place-items-center rounded-lg border-2 border-white/80"><UploadIcon size={22} /></span>
          Upload
        </button>
        <button
          onClick={onRecordPress}
          disabled={!!camError || step === "countdown"}
          aria-label={step === "recording" ? "Stop recording" : "Record"}
          className="grid h-[78px] w-[78px] place-items-center rounded-full border-[5px] border-[#FE2C55]/60 disabled:opacity-40"
        >
          <span className={`block bg-[#FE2C55] transition-all ${step === "recording" ? "h-7 w-7 rounded-md" : "h-[60px] w-[60px] rounded-full"}`} />
        </button>
        <span className="w-16 text-center text-[12px] text-white/70">{MAX_SEC}s max</span>
      </div>
      <p className="absolute inset-x-0 bottom-3 z-10 text-center text-[11px] text-white/60">Record with your camera or upload a clip</p>
      <input ref={fileRef} type="file" accept="video/*" className="hidden" onChange={onFile} />
    </div>
  );
}
