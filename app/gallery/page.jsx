"use client";

import { title } from "@/components/primitives";
import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useBajaReducedMotion } from "@/components/motion/use-baja-reduced-motion";
import {
  SuspensionReveal,
  TerrainSweep,
} from "@/components/motion/baja-motion";
import { Card } from "@heroui/card";
import { Button } from "@heroui/button";
import { VolumeHighIcon, VolumeMuteIcon } from "@/components/icons";
import { Image } from "@heroui/image";
import { Spinner } from "@heroui/spinner";
import { Modal, ModalContent, ModalBody } from "@heroui/modal";
import { Accordion, AccordionItem } from "@heroui/accordion";
import { eventDates } from "@/config/data";
import {
  fetchGalleryImages,
  fetchGalleryFolders,
  fetchFolderImages,
} from "@/lib/google-drive";

const monthMap = {
  Jan: 0,
  Feb: 1,
  Mar: 2,
  Apr: 3,
  May: 4,
  Jun: 5,
  Jul: 6,
  Aug: 7,
  Sep: 8,
  Oct: 9,
  Nov: 10,
  Dec: 11,
  January: 0,
  February: 1,
  March: 2,
  April: 3,
  May: 4,
  June: 5,
  July: 6,
  August: 7,
  September: 8,
  October: 9,
  November: 10,
  December: 11,
};

const parseManualDate = (dateStr) => {
  if (!dateStr) return 0;
  const parts = dateStr.split(" ");
  if (parts.length < 2) return 0;
  const month = monthMap[parts[0]] ?? 0;
  const year = parseInt(parts[1]);
  if (isNaN(year)) return 0;
  return new Date(year, month).getTime();
};

export default function GalleryPage() {
  const reducedMotion = useBajaReducedMotion();
  const [mediaFilter, setMediaFilter] = useState("all");
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [galleryError, setGalleryError] = useState(false);
  const visibleImages = useMemo(
    () =>
      images.filter((image) => {
        const isVideo = image.mimeType?.includes("video");
        return (
          mediaFilter === "all" ||
          (mediaFilter === "videos" ? isVideo : !isVideo)
        );
      }),
    [images, mediaFilter],
  );
  const [nextPageToken, setNextPageToken] = useState(null);
  const [isFetchingMore, setIsFetchingMore] = useState(false);

  // Folder state
  const [folders, setFolders] = useState([]);
  const [foldersLoading, setFoldersLoading] = useState(true);

  // Video Audio Logic
  const videoRef = useRef(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    // The server preview is still. Only autoplay after the preference is known.
    if (reducedMotion !== false) {
      video.pause();
      return;
    }
    let cancelled = false;
    video.volume = 0.1;
    video.play()?.catch(() => {
      if (cancelled) return;
      // Browsers can block autoplay with sound; fall back to muted playback.
      video.muted = true;
      setIsMuted(true);
      video.play()?.catch(() => {});
    });
    return () => {
      cancelled = true;
      video.pause();
    };
  }, [reducedMotion]);

  const handleVideoEnded = () => {
    if (videoRef.current && !reducedMotion) {
      videoRef.current.muted = true;
      setIsMuted(true);
      videoRef.current.play()?.catch(() => {});
    }
  };

  const toggleVideoPlayback = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play()?.catch(() => {});
    } else {
      videoRef.current.pause();
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      const newState = !videoRef.current.muted;
      videoRef.current.muted = newState;
      setIsMuted(newState);
      if (!newState) {
        videoRef.current.volume = 0.1;
      }
    }
  };
  const [folderImages, setFolderImages] = useState({});
  const [loadingFolders, setLoadingFolders] = useState({});
  const [loadingMoreFolders, setLoadingMoreFolders] = useState({});

  // Lightbox State
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const [activeImageSet, setActiveImageSet] = useState([]);
  const [activeFolderId, setActiveFolderId] = useState(null); // 'global' or folder.id
  const [isWaitingForNext, setIsWaitingForNext] = useState(false);

  // Fixed height for waffle layout
  const FIXED_HEIGHT = 300;

  // Infinite Scroll Implementation
  const [hasMore, setHasMore] = useState(true);

  const fetchInitialImages = useCallback(async () => {
    setLoading(true);
    setGalleryError(false);
    try {
      const data = await fetchGalleryImages();
      if (data.images) {
        setImages(data.images);
        setNextPageToken(data.nextPageToken);
        setHasMore(!!data.nextPageToken);
      }
    } catch (error) {
      console.error("Failed to fetch gallery images", error);
      setGalleryError(true);
      setHasMore(false);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load; the same request can be retried after an API failure.
  useEffect(() => {
    fetchInitialImages();
  }, [fetchInitialImages]);

  // Fetch folders
  useEffect(() => {
    const loadFolders = async () => {
      try {
        const data = await fetchGalleryFolders();
        if (data.folders) {
          // Sort folders based on manual dates (descending - newest first)
          const sortedFolders = [...data.folders].sort((a, b) => {
            const dateA = parseManualDate(eventDates[a.name]);
            const dateB = parseManualDate(eventDates[b.name]);
            return dateB - dateA;
          });
          setFolders(sortedFolders);
        }
      } catch (error) {
        console.error("Failed to fetch folders", error);
      } finally {
        setFoldersLoading(false);
      }
    };

    loadFolders();
  }, []);

  // Load images for a specific folder when accordion is expanded
  const loadFolderImagesHandler = async (folderId) => {
    // Don't reload if already loaded
    if (folderImages[folderId]) return;

    setLoadingFolders((prev) => ({ ...prev, [folderId]: true }));
    try {
      const data = await fetchFolderImages(folderId);
      if (data.images) {
        // Store images AND the next page token
        setFolderImages((prev) => ({
          ...prev,
          [folderId]: {
            images: data.images,
            nextPageToken: data.nextPageToken || null,
          },
        }));
      }
    } catch (error) {
      console.error(`Failed to fetch images for folder ${folderId}`, error);
    } finally {
      setLoadingFolders((prev) => ({ ...prev, [folderId]: false }));
    }
  };

  const loadMoreFolderImages = async (folderId) => {
    const folderData = folderImages[folderId];
    if (
      !folderData ||
      !folderData.nextPageToken ||
      loadingMoreFolders[folderId]
    )
      return;

    setLoadingMoreFolders((prev) => ({ ...prev, [folderId]: true }));
    try {
      const data = await fetchFolderImages(folderId, folderData.nextPageToken);

      if (data.images) {
        setFolderImages((prev) => ({
          ...prev,
          [folderId]: {
            images: [...prev[folderId].images, ...data.images],
            nextPageToken: data.nextPageToken || null,
          },
        }));
      }
    } catch (error) {
      console.error(`Failed to load more images for folder ${folderId}`, error);
    } finally {
      setLoadingMoreFolders((prev) => ({ ...prev, [folderId]: false }));
    }
  };

  // Fetch more images
  const loadMoreImages = useCallback(async () => {
    if (!nextPageToken || isFetchingMore || !hasMore) return;

    setIsFetchingMore(true);
    try {
      const data = await fetchGalleryImages(nextPageToken);

      if (data.images && data.images.length > 0) {
        setImages((prev) => [...prev, ...data.images]);
        setNextPageToken(data.nextPageToken);
        setHasMore(!!data.nextPageToken);
      } else {
        setHasMore(false);
      }
    } catch (error) {
      console.error("Failed to load more images", error);
    } finally {
      setIsFetchingMore(false);
    }
  }, [nextPageToken, isFetchingMore, hasMore]);

  // Intersection Observer for Infinite Scroll
  useEffect(() => {
    // A filtered page can contain no matches. Keep Load More explicit in that
    // case instead of automatically walking every page of the Drive library.
    if (mediaFilter !== "all") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isFetchingMore) {
          loadMoreImages();
        }
      },
      { threshold: 0.1, rootMargin: "100px" }, // Trigger when nearing the button
    );

    const target = document.getElementById("load-more-trigger");
    if (target) observer.observe(target);

    return () => {
      if (target) observer.unobserve(target);
    };
  }, [loadMoreImages, hasMore, isFetchingMore, mediaFilter]);

  // Sync activeImageSet whenever source data changes while lightbox is open
  useEffect(() => {
    if (!isOpen) {
      setActiveFolderId(null);
      setIsWaitingForNext(false);
      return;
    }

    if (activeFolderId === "global") {
      setActiveImageSet(visibleImages);
    } else if (activeFolderId && folderImages[activeFolderId]) {
      setActiveImageSet(folderImages[activeFolderId].images);
    }
  }, [isOpen, activeFolderId, visibleImages, folderImages]);

  // Advance lightbox once data is loaded if we were waiting
  useEffect(() => {
    if (isWaitingForNext && selectedIndex !== null) {
      // If more images were loaded
      if (selectedIndex < activeImageSet.length - 1) {
        const nextIdx = selectedIndex + 1;
        setSelectedIndex(nextIdx);
        setSelectedImage(activeImageSet[nextIdx]);
        setIsWaitingForNext(false);
      }
    }
  }, [isWaitingForNext, selectedIndex, activeImageSet]);

  const handleImageClick = (image, index, folderId = "global") => {
    setActiveFolderId(folderId);
    // Initial set - will be kept in sync by the useEffect above
    const initialSet =
      folderId === "global" ? visibleImages : folderImages[folderId].images;
    setActiveImageSet(initialSet);
    setSelectedImage(image);
    setSelectedIndex(index);
    setIsOpen(true);
  };

  // Sync background scroll with lightbox traversal
  useEffect(() => {
    if (!isOpen || !selectedImage || !activeFolderId) return;

    const targetId = `thumb-${activeFolderId}-${selectedImage.id}`;
    const element = document.getElementById(targetId);
    if (element) {
      element.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "center",
      });
    }
  }, [isOpen, selectedImage, activeFolderId, reducedMotion]);

  const handleClose = () => {
    setIsOpen(false);
    setTimeout(() => {
      setSelectedImage(null);
      setSelectedIndex(null);
    }, 300);
  };

  const handlePrev = useCallback(() => {
    if (selectedIndex === null || activeImageSet.length === 0) return;
    const newIndex =
      (selectedIndex - 1 + activeImageSet.length) % activeImageSet.length;
    setSelectedIndex(newIndex);
    setSelectedImage(activeImageSet[newIndex]);
  }, [selectedIndex, activeImageSet]);

  const handleNext = useCallback(() => {
    if (selectedIndex === null || activeImageSet.length === 0) return;

    // If we are at the last image and there's more to load
    if (selectedIndex === activeImageSet.length - 1) {
      if (activeFolderId === "global" && hasMore && mediaFilter === "all") {
        setIsWaitingForNext(true);
        loadMoreImages();
        return;
      } else if (
        activeFolderId &&
        activeFolderId !== "global" &&
        folderImages[activeFolderId]?.nextPageToken
      ) {
        setIsWaitingForNext(true);
        loadMoreFolderImages(activeFolderId);
        return;
      }
    }

    const newIndex = (selectedIndex + 1) % activeImageSet.length;
    setSelectedIndex(newIndex);
    setSelectedImage(activeImageSet[newIndex]);
  }, [
    selectedIndex,
    activeImageSet,
    activeFolderId,
    hasMore,
    folderImages,
    loadMoreImages,
    mediaFilter,
  ]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "ArrowLeft") handlePrev();
      if (e.key === "ArrowRight") handleNext();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handlePrev, handleNext]);

  // Handle accordion selection change to load images
  const handleSelectionChange = (keys) => {
    // keys is a Set of selected keys (folder IDs)
    keys.forEach((key) => {
      loadFolderImagesHandler(key);
    });
  };

  // Stable IDs preserve mounted thumbnails when filters or pages change.
  // No layout projection is needed for this potentially long media list.
  const renderThumbnail = (image, index, folderId = "global") => {
    const aspectRatio =
      image.width && image.height ? image.width / image.height : 1;
    const isVideo = image.mimeType?.includes("video");
    return (
      <motion.div
        key={image.id}
        data-baja-motion
        className="relative shrink-0 max-w-full"
        style={{ height: FIXED_HEIGHT, width: FIXED_HEIGHT * aspectRatio }}
        initial={reducedMotion ? false : { opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.05 }}
        exit={reducedMotion ? undefined : { opacity: 0, scale: 0.985 }}
        whileHover={reducedMotion ? undefined : { y: -3, scale: 1.012 }}
        transition={{ duration: reducedMotion ? 0 : 0.18, ease: "easeOut" }}
      >
        <Card
          id={`thumb-${folderId}-${image.id}`}
          isPressable
          disableAnimation={!!reducedMotion}
          onPress={() => handleImageClick(image, index, folderId)}
          aria-label={`Open ${isVideo ? "video" : "photo"}: ${image.alt}`}
          radius="none"
          className="group h-full w-full border-none bg-transparent shadow-sm overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#EE3124]"
        >
          <div className="relative w-full h-full">
            <Image
              alt={image.alt}
              className={`h-full w-full ${isVideo ? "object-contain" : "object-cover"} !opacity-100`}
              classNames={{ wrapper: "!h-full !w-full !max-w-full" }}
              src={image.src}
              style={{ height: FIXED_HEIGHT, width: "100%" }}
              referrerPolicy="no-referrer"
              loading="lazy"
              onLoad={(e) =>
                e.currentTarget.setAttribute("data-loaded", "true")
              }
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-[#EE3124] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity motion-reduce:transition-none z-20"
            />
            {isVideo && (
              <div
                aria-hidden="true"
                className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/40 transition-colors z-10 pointer-events-none"
              >
                <div className="bg-white/20 backdrop-blur-sm rounded-full p-3 shadow-lg">
                  <svg
                    fill="white"
                    viewBox="0 0 24 24"
                    className="w-8 h-8 text-white"
                  >
                    <path d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z" />
                  </svg>
                </div>
              </div>
            )}
          </div>
        </Card>
      </motion.div>
    );
  };

  return (
    <div className="flex flex-col gap-0 w-full relative">
      {/* Hero Video Section - Fixed Background */}
      <div
        className={`baja-gallery-video ${reducedMotion ? "absolute top-0" : "fixed top-16"} left-0 w-full z-0 pointer-events-none`}
      >
        <div className="relative w-full aspect-video max-h-screen overflow-hidden">
          <video
            ref={videoRef}
            className="absolute inset-0 w-full h-full object-cover filter scale-105"
            src="/winter2026jump.mov"
            muted={false}
            playsInline
            preload="metadata"
            onPlay={() => setIsVideoPlaying(true)}
            onPause={() => setIsVideoPlaying(false)}
            onEnded={handleVideoEnded}
          />
        </div>
      </div>

      {/* Spacer to push content down - matching video aspect ratio - contains scrolling overlay */}
      <div className="w-full aspect-video h-full relative pointer-events-none z-10">
        {/* Overlay Content - Scrolling with Spacer */}
        <div className="absolute inset-0 flex flex-col items-center justify-center z-10 bg-black/40 px-6 pb-14 sm:pb-0 text-center">
          <SuspensionReveal className="flex flex-col items-center">
            <h1
              className={title({
                class: "!text-4xl md:!text-6xl text-white drop-shadow-lg",
              })}
            >
              Gallery
            </h1>
            <p className="mt-4 text-xl text-white/90 font-medium drop-shadow-md">
              TMU Baja SAE's Photo and Video Gallery
            </p>
          </SuspensionReveal>
        </div>

        {/* Mute Button - Scrolling with Spacer */}
        <div className="absolute bottom-4 right-4 sm:bottom-8 sm:right-8 z-20 pointer-events-auto flex gap-2">
          <Button
            variant="flat"
            className="bg-black/60 hover:bg-black/80 text-white rounded-full backdrop-blur-md"
            onPress={toggleVideoPlayback}
            aria-label={
              isVideoPlaying
                ? "Pause background video"
                : "Play background video"
            }
          >
            {isVideoPlaying ? "Pause video" : "Play video"}
          </Button>
          <Button
            isIconOnly
            aria-label={
              isMuted ? "Unmute background video" : "Mute background video"
            }
            variant="flat"
            className="bg-black/40 hover:bg-black/60 text-white rounded-full backdrop-blur-md"
            onPress={toggleMute}
          >
            {isMuted ? <VolumeMuteIcon /> : <VolumeHighIcon />}
          </Button>
        </div>
      </div>

      {/* Main Content - Relative to scroll over fixed video */}
      <div className="relative z-10 bg-background w-full">
        <div className="container mx-auto max-w-7xl flex flex-col gap-8 py-8 md:py-10 px-4 sm:px-6 w-full">
          <TerrainSweep className="h-6 w-full" />
          {/* Event Folders Accordion */}
          {!foldersLoading && folders.length > 0 && (
            <div className="flex flex-col gap-4">
              <h2 className="text-xl font-bold">Events</h2>
              <Accordion
                variant="splitted"
                onSelectionChange={handleSelectionChange}
              >
                {folders.map((folder) => (
                  <AccordionItem
                    key={folder.id}
                    aria-label={folder.name}
                    title={
                      <div className="flex items-center gap-3">
                        {folder.coverImage ? (
                          <div className="w-12 h-12 rounded-sm overflow-hidden flex-shrink-0">
                            <Image
                              src={folder.coverImage}
                              alt={folder.name}
                              className="w-full h-full object-cover !opacity-100"
                              width={48}
                              height={48}
                              referrerPolicy="no-referrer"
                              onLoad={(e) =>
                                e.currentTarget.setAttribute(
                                  "data-loaded",
                                  "true",
                                )
                              }
                            />
                          </div>
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-default-200 flex items-center justify-center flex-shrink-0">
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              fill="none"
                              viewBox="0 0 24 24"
                              strokeWidth={1.5}
                              stroke="currentColor"
                              className="w-6 h-6 text-default-500"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
                              />
                            </svg>
                          </div>
                        )}
                        <div className="flex flex-col text-left">
                          <span className="text-medium font-semibold">
                            {folder.name}
                          </span>
                          <span className="text-small text-default-500">
                            {folder.count || 0} items
                          </span>
                        </div>
                        <div className="flex-grow"></div>
                        {eventDates[folder.name] && (
                          <span className="text-small text-default-400 font-medium pr-4">
                            {eventDates[folder.name]}
                          </span>
                        )}
                      </div>
                    }
                  >
                    {loadingFolders[folder.id] ? (
                      <div className="flex justify-center items-center py-10">
                        <Spinner size="lg" label="Loading images..." />
                      </div>
                    ) : folderImages[folder.id] ? (
                      <div className="flex flex-col gap-4 w-full items-center py-4">
                        <div className="flex flex-wrap gap-4 w-full justify-center">
                          {folderImages[folder.id].images.map((image, idx) =>
                            renderThumbnail(image, idx, folder.id),
                          )}
                        </div>

                        {folderImages[folder.id].nextPageToken && (
                          <Button
                            variant="flat"
                            color="primary"
                            isLoading={loadingMoreFolders[folder.id]}
                            onPress={() => loadMoreFolderImages(folder.id)}
                            className="mt-4"
                          >
                            Load More
                          </Button>
                        )}
                      </div>
                    ) : null}
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          )}

          {/* Main Gallery Section */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 id="gallery-media-heading" className="text-xl font-bold">
                Trackside Media
              </h2>
              <p className="mt-1 text-sm text-default-600" aria-live="polite">
                {loading
                  ? "Loading media…"
                  : `${visibleImages.length} loaded ${mediaFilter === "all" ? "photos and videos" : mediaFilter}`}
              </p>
            </div>
            <div
              role="group"
              aria-label="Filter loaded gallery media"
              className="flex flex-wrap gap-2"
            >
              {[
                ["all", "All media"],
                ["photos", "Photos"],
                ["videos", "Videos"],
              ].map(([value, label]) => (
                <Button
                  key={value}
                  aria-pressed={mediaFilter === value}
                  aria-controls="gallery-media-grid"
                  color={mediaFilter === value ? "primary" : "default"}
                  variant={mediaFilter === value ? "solid" : "flat"}
                  disableAnimation={!!reducedMotion}
                  onPress={() => setMediaFilter(value)}
                  className="font-semibold"
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center items-center py-20">
              <Spinner size="lg" label="Loading images..." />
            </div>
          ) : galleryError ? (
            <div className="flex min-h-[300px] flex-col items-center justify-center gap-4 text-center">
              <p role="alert" className="text-default-700">
                We couldn&apos;t load the gallery. Please try again.
              </p>
              <Button variant="flat" onPress={fetchInitialImages}>
                Retry loading media
              </Button>
            </div>
          ) : (
            <>
              {/* Waffle Layout */}
              <div
                id="gallery-media-grid"
                aria-labelledby="gallery-media-heading"
                className="relative flex flex-wrap gap-4 w-full justify-center min-h-[300px]"
              >
                <AnimatePresence initial={false} mode="popLayout">
                  {visibleImages.map((image, index) =>
                    renderThumbnail(image, index),
                  )}
                </AnimatePresence>
                {visibleImages.length === 0 && (
                  <p className="self-center py-16 text-default-600 text-center">
                    No {mediaFilter === "all" ? "media" : mediaFilter} in the
                    loaded items.
                    {hasMore ? " Load more to keep exploring." : ""}
                  </p>
                )}
              </div>
              {/* Load More Button / Trigger element for Infinite Scroll */}
              {hasMore && (
                <div
                  id="load-more-trigger"
                  className="flex justify-center items-center w-full mt-12 pb-24"
                >
                  <Button
                    variant="flat"
                    color="primary"
                    isLoading={isFetchingMore}
                    onPress={loadMoreImages}
                    className="min-w-[200px] font-semibold"
                    size="lg"
                  >
                    Load More
                  </Button>
                </div>
              )}
            </>
          )}

          {/* Lightbox Modal */}
          <Modal
            isOpen={isOpen}
            onClose={handleClose}
            size="full"
            backdrop="blur"
            disableAnimation={!!reducedMotion}
            classNames={{
              base: "bg-transparent shadow-none",
              header: "border-b-0",
              body: "p-0 bg-transparent shadow-none",
              closeButton:
                "hover:bg-white/5 active:bg-white/10 text-white z-50 top-4 right-4",
            }}
          >
            <ModalContent>
              {(onClose) => (
                <ModalBody className="relative flex items-center justify-center h-full w-full">
                  <Button
                    isIconOnly
                    aria-label="Previous media"
                    variant="flat"
                    className="absolute left-4 z-50 text-white bg-black/20 hover:bg-black/40 hidden sm:flex"
                    onPress={handlePrev}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={2}
                      stroke="currentColor"
                      className="w-6 h-6"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M15.75 19.5L8.25 12l7.5-7.5"
                      />
                    </svg>
                  </Button>

                  {/* Folder Info and Counter Overlay */}
                  <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-1 pointer-events-none">
                    <div className="bg-black/40 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/10 shadow-lg">
                      <div className="flex items-center gap-2">
                        <span className="text-white/90 font-semibold text-sm">
                          {activeFolderId === "global"
                            ? mediaFilter === "all"
                              ? "All Media"
                              : mediaFilter === "videos"
                                ? "Videos"
                                : "Photos"
                            : folders.find((f) => f.id === activeFolderId)
                                ?.name || "Event"}
                        </span>
                        <div className="w-1 h-1 rounded-full bg-white/30"></div>
                        <span className="text-white/70 font-medium text-xs font-mono">
                          {(selectedIndex ?? 0) + 1} /{" "}
                          {activeFolderId === "global"
                            ? activeImageSet.length
                            : folders.find((f) => f.id === activeFolderId)
                                ?.count || activeImageSet.length}
                        </span>
                      </div>
                    </div>
                  </div>

                  <AnimatePresence initial={false} mode="wait">
                    {selectedImage && (
                      <motion.div
                        key={selectedImage.id}
                        data-baja-motion
                        initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: reducedMotion ? 0 : 0.12 }}
                        className="relative group max-w-[90%] max-h-[90%] flex justify-center items-center w-full h-full"
                      >
                        {selectedImage.mimeType &&
                        selectedImage.mimeType.includes("video") ? (
                          <iframe
                            src={`https://drive.google.com/file/d/${selectedImage.id}/preview`}
                            className="max-h-[80vh] w-auto max-w-[90vw] border-none rounded-lg shadow-2xl"
                            style={{
                              aspectRatio:
                                selectedImage.width && selectedImage.height
                                  ? `${selectedImage.width} / ${selectedImage.height}`
                                  : "16 / 9",
                            }}
                            allow="autoplay"
                            title={selectedImage.alt}
                          />
                        ) : (
                          <Image
                            src={selectedImage.src}
                            alt={selectedImage.alt}
                            className="max-h-[85vh] w-auto max-w-[90vw] object-contain rounded-lg shadow-2xl !opacity-100"
                            referrerPolicy="no-referrer"
                            onLoad={(e) =>
                              e.currentTarget.setAttribute(
                                "data-loaded",
                                "true",
                              )
                            }
                          />
                        )}

                        {/* Caption Overlay - Hidden as requested */}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Next Button */}
                  <Button
                    isIconOnly
                    aria-label="Next media"
                    variant="flat"
                    isLoading={isWaitingForNext}
                    className="absolute right-4 z-50 text-white bg-black/20 hover:bg-black/40 hidden sm:flex"
                    onPress={handleNext}
                  >
                    {!isWaitingForNext && (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={2}
                        stroke="currentColor"
                        className="w-6 h-6"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M8.25 4.5l7.5 7.5-7.5 7.5"
                        />
                      </svg>
                    )}
                  </Button>
                </ModalBody>
              )}
            </ModalContent>
          </Modal>
        </div>
      </div>
    </div>
  );
}
