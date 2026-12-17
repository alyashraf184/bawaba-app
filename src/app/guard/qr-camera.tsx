"use client";

import type QrScanner from "qr-scanner";
import { Camera, CameraOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

/**
 * Live camera QR reader. The scanning library is downloaded only when the
 * guard turns the camera on, so the page itself stays small and fast. It uses
 * the phone's built-in QR detector where there is one and pauses by itself
 * while the screen is hidden.
 */
/** Width in pixels each camera frame is shrunk to before decoding. */
const SCAN_SIZE = 600;

export function QrCamera({ onScan }: { onScan: (text: string) => void }) {
  const t = useTranslations("guard.camera");
  const videoRef = useRef<HTMLVideoElement>(null);
  const onScanRef = useRef(onScan);
  const [active, setActive] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    onScanRef.current = onScan;
  });

  useEffect(() => {
    if (!active) return;
    let scanner: QrScanner | undefined;
    let cancelled = false;

    import("qr-scanner")
      .then(async ({ default: Scanner }) => {
        if (cancelled || !videoRef.current) return;
        scanner = new Scanner(videoRef.current, (result) => onScanRef.current(result.data), {
          returnDetailedScanResult: true,
          preferredCamera: "environment",
          maxScansPerSecond: 8,
          // Look at the WHOLE picture (shrunk for speed), not just a box in
          // the middle: visitors often hold their phone close to the camera.
          calculateScanRegion: (video) => ({
            x: 0,
            y: 0,
            width: video.videoWidth,
            height: video.videoHeight,
            downScaledWidth: SCAN_SIZE,
            downScaledHeight: Math.round((SCAN_SIZE * video.videoHeight) / video.videoWidth),
          }),
        });
        await scanner.start();
      })
      .catch(() => {
        if (cancelled) return;
        setFailed(true);
        setActive(false);
      });

    return () => {
      cancelled = true;
      scanner?.destroy();
    };
  }, [active]);

  return (
    <div className="space-y-3">
      <div className={active ? "overflow-hidden rounded-xl bg-black" : "hidden"}>
        <video ref={videoRef} className="aspect-[4/3] w-full object-contain" muted playsInline />
      </div>
      {failed && (
        <Alert variant="destructive">
          <AlertDescription>{t("error")}</AlertDescription>
        </Alert>
      )}
      <Button
        type="button"
        size="lg"
        variant={active ? "outline" : "default"}
        className="h-14 w-full text-base"
        onClick={() => {
          setFailed(false);
          setActive((on) => !on);
        }}
      >
        {active ? <CameraOff data-icon="inline-start" /> : <Camera data-icon="inline-start" />}
        {active ? t("stop") : t("start")}
      </Button>
    </div>
  );
}
