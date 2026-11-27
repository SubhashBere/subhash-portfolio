import React from 'react';
import { colors } from '../design/tokens';

interface ProjectCardProps {
  title: string;
  description: string;
  mediaUrl: string; // can be image or video URL
  alt?: string;
}

/**
 * Detects if the supplied URL points to a video based on file extension.
 * Supports common web video formats.
 */
const isVideo = (url: string) => /\.(mp4|webm|ogg)$/i.test(url);

export const ProjectCard: React.FC<ProjectCardProps> = ({ title, description, mediaUrl, alt = '' }) => {
  const video = isVideo(mediaUrl);

  return (
    <article className="project-card" aria-labelledby={`proj-${title}`}>
      <figure className="project-media">
        {video ? (
          <video
            src={mediaUrl}
            controls
            muted
            preload="metadata"
            aria-label={title}
            style={{ width: '100%', borderRadius: '4px' }}
          />
        ) : (
          <img
            src={mediaUrl}
            alt={alt || title}
            loading="lazy"
            style={{ width: '100%', borderRadius: '4px' }}
          />
        )}
      </figure>
      <figcaption className="project-meta" style={{ padding: '0.75rem 0' }}>
        <h3 id={`proj-${title}`} className="project-title" style={{ margin: 0, color: colors.primaryGold }}>
          {title}
        </h3>
        <p className="project-desc" style={{ margin: '0.5rem 0 0', color: colors.text }}>
          {description}
        </p>
      </figcaption>
    </article>
  );
};
