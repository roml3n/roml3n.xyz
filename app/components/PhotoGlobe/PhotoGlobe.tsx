"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { flushSync } from "react-dom";
import dynamic from "next/dynamic";

import { GlobeCard, type GlobeCardElements } from "./GlobeCard";
import {
  CLICKABLE_DEPTH,
  TABBABLE_DEPTH,
  cardPose,
  cardShadow,
  cardTransform,
  rotationBasis,
  shadowStep,
} from "./globePose";
import type { RectSnapshot } from "./PhotoGlobeOverlay";
import { createSphereLayout } from "./sphereLayout";
import { useGlobeRotation, type GlobeRotation } from "./useGlobeRotation";
import { usePhotoGlobeMotion } from "./PhotoGlobeMotionProvider";

import type { PhotoMeta, PhotoOrientation } from "@/app/data/photos";
import { cursorNativeProps } from "@/app/components/cursor/cursorProps";
import { playSound, preloadSounds } from "@/app/components/sound/uiSound";

interface Photo {
  alt?: string;
  id: string;
  imageSrc: string;
  meta?: PhotoMeta;
  orientation?: PhotoOrientation;
}

// The lightbox (overlay + postcard, framer-motion, the handwriting font) is
// most of this route's JS but only matters once a photo is opened, so it is
// split out of the first load. `warmOverlay` fetches it ahead of time: on
// idle after the globe mounts, and again on the first press or hover, so the
// chunk is already there by the time a card opens.
const loadOverlay = () => import("./PhotoGlobeOverlay");
const PhotoGlobeOverlay = dynamic(
  () => loadOverlay().then((mod) => mod.PhotoGlobeOverlay),
  { ssr: false },
);

let overlayWarm: Promise<unknown> | null = null;
function warmOverlay() {
  overlayWarm ??= loadOverlay().catch(() => {
    overlayWarm = null;
  });
}

const RADIUS = 338;
const EAGER_CARD_COUNT = 4;
const CAMERA_DISTANCE = 820;
const RAD_TO_DEG = 180 / Math.PI;

interface MountedCard extends GlobeCardElements {
  /** Last values written to the DOM, so unchanged ones are skipped. */
  clickable: boolean;
  shadowStep: number;
  tabbable: boolean;
}

interface SelectedPhoto extends Photo {
  closing: boolean;
  navDirection: 1 | -1 | null;
  originRect: RectSnapshot;
  originLatitude: number;
  originLongitude: number;
  originRoll: number;
  navigatedDuringOpen: boolean;
  returnRect: RectSnapshot | null;
  returnLatitude: number;
  returnLongitude: number;
  returnToOriginRect: boolean;
  /** The globe card's loaded image, shown first while the full one loads. */
  thumbSrc?: string;
}

function snapshotRect(rect: DOMRect): RectSnapshot {
  return {
    height: rect.height,
    left: rect.left,
    top: rect.top,
    width: rect.width,
  };
}

export function PhotoGlobe({
  photos,
}: {
  photos: readonly Photo[];
}) {
  const [selectedPhoto, setSelectedPhoto] =
    useState<SelectedPhoto | null>(null);
  const [focusRotation, setFocusRotation] =
    useState<GlobeRotation | null>(null);
  const mountedCards = useRef(new Map<string, MountedCard>());
  const returningPhotoId = useRef<string | null>(null);
  const [globeHovered, setGlobeHovered] = useState(false);
  const [globeSlotRevealed, setGlobeSlotRevealed] = useState(false);

  const rotationMode = selectedPhoto
    ? "frozen"
    : globeHovered
      ? "slow"
      : "normal";

  const motion = usePhotoGlobeMotion();

  const layout = useMemo(() => {
    return createSphereLayout(
      photos.map((photo) => photo.id),
      RADIUS,
    );
  }, [photos]);

  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  const photosRef = useRef(photos);
  photosRef.current = photos;

  const photoIndexById = useMemo(
    () => new Map(photos.map((photo, index) => [photo.id, index])),
    [photos],
  );
  const photoIndexByIdRef = useRef(photoIndexById);
  photoIndexByIdRef.current = photoIndexById;

  // Writes every card's pose straight to the DOM. Runs from the rotation
  // hook's animation loop, so the globe spins without React re-rendering.
  // Cards keep a fixed DOM order: inside a preserve-3d scene the browser
  // depth-sorts them itself, so re-sorting (which moved DOM nodes every
  // frame) and z-index were pure overhead.
  const applyRotation = useCallback((rotation: GlobeRotation) => {
    const points = layoutRef.current;
    const basis = rotationBasis(rotation);

    for (let index = 0; index < points.length; index += 1) {
      const point = points[index];
      const card = mountedCards.current.get(photosRef.current[index].id);

      if (!card) {
        continue;
      }

      const pose = cardPose(point, basis, RADIUS);

      card.button.style.transform = cardTransform(pose, point.poleScale);

      const step = shadowStep(pose.depth);

      if (step !== card.shadowStep) {
        card.shadowStep = step;
        card.face.style.boxShadow = cardShadow(step);
      }

      const clickable = pose.depth > CLICKABLE_DEPTH;

      if (clickable !== card.clickable) {
        card.clickable = clickable;
        card.button.toggleAttribute("data-clickable", clickable);

        if (clickable) {
          card.button.removeAttribute("aria-hidden");
        } else {
          card.button.setAttribute("aria-hidden", "true");
        }
      }

      const tabbable = pose.depth > TABBABLE_DEPTH;

      if (tabbable !== card.tabbable) {
        card.tabbable = tabbable;
        card.button.tabIndex = tabbable ? 0 : -1;
      }
    }
  }, []);

  const rotationRef = useGlobeRotation(
    rotationMode,
    focusRotation,
    motion.globeRotation,
    applyRotation,
  );

  // Server render / first paint pose. Computed once so React never rewrites
  // the styles the animation loop now owns.
  const [initialRotation] = useState<GlobeRotation>(() => ({
    x: motion.globeRotation.idleTiltX,
    y: 0,
  }));

  const initialCards = useMemo(() => {
    const basis = rotationBasis(initialRotation);

    return layout.map((point) => {
      const pose = cardPose(point, basis, RADIUS);
      const step = shadowStep(pose.depth);

      return {
        clickable: pose.depth > CLICKABLE_DEPTH,
        tabbable: pose.depth > TABBABLE_DEPTH,
        shadow: cardShadow(step),
        shadowStep: step,
        transform: cardTransform(pose, point.poleScale),
      };
    });
  }, [initialRotation, layout]);

  // The few cards nearest the camera on first paint are what the LCP lands
  // on; load just those eagerly at high priority (same 54px image, so the
  // LCP element doesn't get any heavier). The rest stay lazy.
  const eagerCardIndices = useMemo(() => {
    const basis = rotationBasis(initialRotation);

    return new Set(
      layout
        .map((point, index) => ({
          depth: cardPose(point, basis, RADIUS).depth,
          index,
        }))
        .sort((a, b) => b.depth - a.depth)
        .slice(0, EAGER_CARD_COUNT)
        .map(({ index }) => index),
    );
  }, [initialRotation, layout]);

  const initialCardsRef = useRef(initialCards);
  initialCardsRef.current = initialCards;

  const registerCard = useCallback(
    (id: string, elements: GlobeCardElements | null) => {
      if (!elements) {
        mountedCards.current.delete(id);
        return;
      }

      const index = photoIndexByIdRef.current.get(id);
      const initial =
        index === undefined ? undefined : initialCardsRef.current[index];

      mountedCards.current.set(id, {
        ...elements,
        clickable: initial?.clickable ?? false,
        shadowStep: initial?.shadowStep ?? -1,
        tabbable: initial?.tabbable ?? false,
      });
    },
    [],
  );

  /** Current on-screen pose of one card, read on demand (clicks, close). */
  const poseOf = (id: string) => {
    const index = photoIndexById.get(id);
    const point = index === undefined ? undefined : layout[index];

    return point
      ? cardPose(point, rotationBasis(rotationRef.current), RADIUS)
      : null;
  };

  // Warm the lightbox chunk once the page has settled: after `load`, then
  // the next idle period, so it never competes with first paint or the
  // globe's first frames.
  useEffect(() => {
    let idleHandle: number | undefined;
    let timeoutHandle: number | undefined;

    const schedule = () => {
      if (window.requestIdleCallback) {
        idleHandle = window.requestIdleCallback(warmOverlay, { timeout: 3000 });
      } else {
        timeoutHandle = window.setTimeout(warmOverlay, 1500);
      }
    };

    if (document.readyState === "complete") {
      schedule();
    } else {
      window.addEventListener("load", schedule, { once: true });
    }

    return () => {
      window.removeEventListener("load", schedule);
      if (idleHandle !== undefined) window.cancelIdleCallback(idleHandle);
      if (timeoutHandle !== undefined) window.clearTimeout(timeoutHandle);
    };
  }, []);

  useEffect(() => {
    if (selectedPhoto || !returningPhotoId.current) {
      return;
    }

    mountedCards.current.get(returningPhotoId.current)?.button.focus();
    returningPhotoId.current = null;
  }, [selectedPhoto]);

  const navigateSelectedPhoto = (delta: 1 | -1) => {
    if (!selectedPhoto || selectedPhoto.closing) {
      return;
    }

    const index = photos.findIndex(
      (photo) => photo.id === selectedPhoto.id,
    );

    if (index === -1) {
      return;
    }

    const nextIndex = (index + delta + photos.length) % photos.length;
    const next = photos[nextIndex];
    const point = layout[nextIndex];

    if (point) {
      setFocusRotation({
        x: point.latitude * RAD_TO_DEG,
        y: point.longitude * RAD_TO_DEG,
      });
    }

    setSelectedPhoto({
      ...selectedPhoto,
      alt: next.alt,
      id: next.id,
      imageSrc: next.imageSrc,
      meta: next.meta,
      orientation: next.orientation,
      navDirection: delta,
      navigatedDuringOpen: true,
    });
  };

  const closeSelectedPhoto = () => {
    if (!selectedPhoto || selectedPhoto.closing) {
      return;
    }

    playSound("close");

    const face = mountedCards.current.get(selectedPhoto.id)?.face;
    const pose = poseOf(selectedPhoto.id);
    const navigated = selectedPhoto.navigatedDuringOpen;
    const measuredRect = face
      ? snapshotRect(face.getBoundingClientRect())
      : selectedPhoto.originRect;

    setSelectedPhoto({
      ...selectedPhoto,
      closing: true,
      thumbSrc: face?.querySelector("img")?.currentSrc || selectedPhoto.thumbSrc,
      returnRect: measuredRect,
      returnLatitude: pose?.latitude ?? selectedPhoto.originLatitude,
      returnLongitude: pose?.longitude ?? selectedPhoto.originLongitude,
      returnToOriginRect: !navigated,
    });
  };

  const openCard = (id: string) => {
    const index = photoIndexById.get(id);
    const face = mountedCards.current.get(id)?.face;
    const pose = poseOf(id);

    if (index === undefined || !face || !pose) {
      return;
    }

    const photo = photos[index];

    setFocusRotation(null);
    setGlobeSlotRevealed(false);

    setSelectedPhoto({
      closing: false,
      alt: photo.alt ?? `Photo ${index + 1}`,
      id: photo.id,
      imageSrc: photo.imageSrc,
      meta: photo.meta,
      orientation: photo.orientation,
      navDirection: null,
      originRect: snapshotRect(face.getBoundingClientRect()),
      originLatitude: pose.latitude,
      originLongitude: pose.longitude,
      originRoll: layout[index].roll,
      navigatedDuringOpen: false,
      returnRect: null,
      returnLatitude: pose.latitude,
      returnLongitude: pose.longitude,
      returnToOriginRect: true,
      thumbSrc: face.querySelector("img")?.currentSrc || undefined,
    });
  };

  // Stable identity so memoized cards never re-render because of it.
  const openCardRef = useRef(openCard);
  openCardRef.current = openCard;
  const selectCard = useCallback((id: string) => openCardRef.current(id), []);

  const globeStyle = useMemo(
    () =>
      ({
        perspective: `${CAMERA_DISTANCE}px`,
        transformStyle: "preserve-3d",
        "--globe-card-hover-scale": motion.globeCard.hoverScale,
        "--globe-card-hover-duration": `${motion.globeCard.hoverDuration}s`,
        "--globe-card-hover-ease": `cubic-bezier(${motion.globeCard.hoverEase.join(", ")})`,
      }) as CSSProperties,
    [motion.globeCard],
  );

  const handleClosingComplete = () => {
    if (!selectedPhoto) {
      return;
    }

    const photoId = selectedPhoto.id;
    returningPhotoId.current = photoId;

    flushSync(() => {
      setGlobeSlotRevealed(false);
      setSelectedPhoto(null);
      setFocusRotation(null);
    });
  };

  return (
    <section
      {...cursorNativeProps()}
      className="flex w-full min-h-0 items-center justify-center overflow-visible"
    >
      <div
        className="relative h-[330px] w-[330px] touch-none scale-[0.6] sm:h-[480px] sm:w-[480px] sm:scale-[0.68] md:h-[580px] md:w-[580px] md:scale-[0.84] lg:h-[665px] lg:w-[665px] lg:scale-100"
        onPointerEnter={() => {
          warmOverlay();
          preloadSounds("open", "close");
          setGlobeHovered(true);
        }}
        onPointerDown={warmOverlay}
        onFocus={warmOverlay}
        onPointerLeave={() => {
          setGlobeHovered(false);
        }}
        style={globeStyle}
      >
        {layout.map((point, index) => {
          const photo = photos[index];

          return (
            <GlobeCard
              key={photo.id}
              id={photo.id}
              imageAlt={photo.alt ?? `Photo ${index + 1}`}
              imageSrc={photo.imageSrc}
              orientation={photo.orientation}
              initialTransform={initialCards[index].transform}
              initialShadow={initialCards[index].shadow}
              initialClickable={initialCards[index].clickable}
              initialTabbable={initialCards[index].tabbable}
              eager={eagerCardIndices.has(index)}
              selected={selectedPhoto?.id === photo.id}
              hidden={selectedPhoto?.id === photo.id && !globeSlotRevealed}
              register={registerCard}
              onSelect={selectCard}
            />
          );
        })}
      </div>

      {selectedPhoto ? (
        <PhotoGlobeOverlay
          photo={selectedPhoto}
          originRect={selectedPhoto.originRect}
          originLatitude={selectedPhoto.originLatitude}
          originLongitude={selectedPhoto.originLongitude}
          returnRect={selectedPhoto.returnRect}
          returnLatitude={selectedPhoto.returnLatitude}
          returnLongitude={selectedPhoto.returnLongitude}
          thumbSrc={selectedPhoto.thumbSrc}
          closing={selectedPhoto.closing}
          navDirection={selectedPhoto.navDirection}
          onClose={closeSelectedPhoto}
          onNavigate={navigateSelectedPhoto}
          onClosingComplete={handleClosingComplete}
          onRevealGlobeSlot={() => {
            setGlobeSlotRevealed(true);
          }}
        />
      ) : null}
    </section>
  );
}
