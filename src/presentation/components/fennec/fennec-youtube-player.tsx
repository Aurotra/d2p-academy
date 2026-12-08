interface FennecYoutubePlayerProps {
  videoId: string;
  title: string;
}

export function FennecYoutubePlayer({ videoId, title }: FennecYoutubePlayerProps) {
  const src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?rel=0`;

  return (
    <div className="overflow-hidden rounded-2xl border border-border-surface bg-navy-950">
      <div className="relative aspect-video w-full">
        <iframe
          src={src}
          title={title}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="absolute inset-0 h-full w-full"
        />
      </div>
    </div>
  );
}
