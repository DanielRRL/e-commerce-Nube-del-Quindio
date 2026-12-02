"use client";

import { useState } from "react";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/cn";
import type { ImageAsset } from "@/types/api";

export function ProductGallery({
  images,
  name,
}: {
  images: ImageAsset[];
  name: string;
}) {
  const [active, setActive] = useState(0);
  const safeActive = Math.min(active, Math.max(images.length - 1, 0));
  const current = images[safeActive];

  return (
    <div>
      <div className="relative overflow-hidden rounded-[1.75rem] border border-borde bg-arena/60 shadow-warm">
        {current ? (
          <img
            src={current.url_1200}
            srcSet={`${current.url_600} 600w, ${current.url_1200} 1200w, ${current.url_1600} 1600w`}
            sizes="(min-width: 1024px) 55vw, 100vw"
            alt={current.alt || name}
            fetchPriority="high"
            className="aspect-[4/5] size-full object-cover"
          />
        ) : (
          <div className="flex aspect-[4/5] flex-col items-center justify-center gap-3 bg-arena/50 text-tinta-suave">
            <ImageOff className="size-10" />
            <p className="text-sm font-semibold">Imagen próximamente</p>
          </div>
        )}
        <span className="absolute bottom-4 left-4 rounded-full bg-papel/95 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-bosque shadow-sm backdrop-blur">
          Entrega local en el Quindío
        </span>
      </div>

      {images.length > 1 ? (
        <div
          className="mt-3 flex gap-2 overflow-x-auto pb-1"
          role="group"
          aria-label="Miniaturas del producto"
        >
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`Ver imagen ${index + 1} de ${images.length}`}
              aria-pressed={index === safeActive}
              className={cn(
                "relative size-20 shrink-0 overflow-hidden rounded-xl border-2 bg-arena transition-colors",
                index === safeActive
                  ? "border-ladrillo"
                  : "border-transparent hover:border-borde",
              )}
            >
              <img
                src={image.url_600}
                alt=""
                loading="lazy"
                className="size-full object-cover"
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
