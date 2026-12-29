"use client";

import { useState } from "react";
import { Crosshair, ExternalLink, MapPin, X } from "lucide-react";
import { toast } from "sonner";
import { buildGoogleMapsUrl, isValidMapUrl } from "@/lib/format";
import type { CustomerLocation } from "@/types/api";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/FormFields";

interface LocationPickerProps {
  value: CustomerLocation | null | undefined;
  onChange: (next: CustomerLocation | null) => void;
  label?: string;
}

export function LocationPicker({
  value,
  onChange,
  label = "الموقع على الخريطة / GPS (اختياري)",
}: LocationPickerProps) {
  const [locating, setLocating] = useState(false);

  const handleUseGps = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      toast.error("المتصفح لا يدعم تحديد الموقع تلقائياً");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        onChange({
          lat,
          lng,
          mapUrl: buildGoogleMapsUrl(lat, lng),
        });
        toast.success("تم تحديد موقعك بنجاح");
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          toast.error("من فضلك اسمح بالوصول للموقع من إعدادات المتصفح");
        } else {
          toast.error("تعذر تحديد الموقع الحالي، يمكنك إدخال الإحداثيات يدوياً");
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  const mapHref =
    value?.mapUrl && isValidMapUrl(value.mapUrl)
      ? value.mapUrl
      : value
        ? buildGoogleMapsUrl(value.lat, value.lng)
        : null;

  return (
    <div className="space-y-3 rounded-2xl border border-sand-deep/75 bg-sand-light/50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-charcoal">
          <MapPin className="h-4 w-4 text-clay" />
          <span>{label}</span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            loading={locating}
            onClick={handleUseGps}
          >
            <Crosshair className="h-4 w-4 text-clay-dark" />
            <span>موقعي الحالي</span>
          </Button>
          {value && (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-charcoal-soft hover:bg-rose-50 hover:text-rose-700"
              aria-label="مسح الموقع"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {value ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs">
            <span className="font-mono font-bold text-emerald-900" dir="ltr">
              {value.lat.toFixed(5)}, {value.lng.toFixed(5)}
            </span>
            {mapHref && (
              <a
                href={mapHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-bold text-emerald-800 hover:underline"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>فتح على الخريطة</span>
              </a>
            )}
          </div>

          <div>
            <Label htmlFor="loc-map-url" className="text-xs">
              رابط خرائط جوجل (اختياري)
            </Label>
            <Input
              id="loc-map-url"
              type="url"
              dir="ltr"
              value={value.mapUrl ?? ""}
              onChange={(e) =>
                onChange({
                  ...value,
                  mapUrl: e.target.value,
                })
              }
              placeholder="https://maps.google.com/?q=..."
              className="h-9 text-start text-xs"
            />
          </div>
        </div>
      ) : (
        <p className="text-xs text-charcoal-muted">
          يساعد المندوب في الوصول إليك أسرع. اضغط &quot;موقعي الحالي&quot; لتسجيل موقعك تلقائياً.
        </p>
      )}
    </div>
  );
}
