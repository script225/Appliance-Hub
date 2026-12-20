"use client";

import { createElement, useState } from "react";
import {
  Refrigerator, WashingMachine, Tv, CookingPot, Microwave,
  AirVent, Droplets, Utensils, Package, type LucideIcon,
} from "lucide-react";

// Stock photos used when an appliance has no image_url of its own.
const CATEGORY_PHOTOS: Record<string, string> = {
  Refrigerator:      "https://images.unsplash.com/photo-1574269909862-7e1d70bb8078?w=640&q=75",
  "Washing Machine": "https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=640&q=75",
  Dishwasher:        "https://images.unsplash.com/photo-1565538810643-b5bdb714032a?w=640&q=75",
  "Air Conditioner": "https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?w=640&q=75",
  Oven:              "https://images.unsplash.com/photo-1556909172-54557c7e4fb7?w=640&q=75",
  Microwave:         "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=640&q=75",
};

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Refrigerator:      Refrigerator,
  "Washing Machine": WashingMachine,
  Television:        Tv,
  Oven:              CookingPot,
  Microwave:         Microwave,
  Dishwasher:        Utensils,
  "Air Conditioner": AirVent,
  "Water Heater":    Droplets,
};

export function categoryIcon(category?: string): LucideIcon {
  return (category && CATEGORY_ICONS[category]) || Package;
}

/**
 * Appliance photo: the appliance's own image_url, then a category stock photo,
 * then a tinted tile with the category icon if both fail to load.
 */
export function ApplianceImage({
  appliance, className, iconSize = 40,
}: {
  appliance: { name?: string; category?: string; image_url?: string | null; color?: string };
  className?: string;
  iconSize?: number;
}) {
  const sources = [appliance.image_url, appliance.category && CATEGORY_PHOTOS[appliance.category]]
    .filter((s): s is string => typeof s === "string" && s.length > 0);
  const [index, setIndex] = useState(0);
  const src = sources[index];
  const color = appliance.color || "#6366F1";

  if (!src) {
    return (
      <div
        className={`flex items-center justify-center ${className ?? ""}`}
        style={{ background: `linear-gradient(135deg, ${color}22 0%, ${color}0D 100%)` }}
      >
        {createElement(categoryIcon(appliance.category), { size: iconSize, strokeWidth: 1.4, style: { color } })}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={appliance.name ?? appliance.category ?? "Appliance"}
      loading="lazy"
      onError={() => setIndex((i) => i + 1)}
      className={`object-cover ${className ?? ""}`}
    />
  );
}
