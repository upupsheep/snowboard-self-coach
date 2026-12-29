import { describe, expect, it } from 'vitest';
import {
  buildYouTubeEmbedUrl,
  extractYouTubeVideoId,
} from '../lib/youtube';
import { LEARNING_STAGES } from '../data/stages';

describe('youtube URL parser and curated catalog integrity', () => {
  it('parses standard watch, short, embed, and youtu.be URLs', () => {
    expect(extractYouTubeVideoId('https://www.youtube.com/watch?v=q0MdqJuc46o')).toBe(
      'q0MdqJuc46o'
    );
    expect(extractYouTubeVideoId('https://youtu.be/K1PPD1cBEzU?t=12')).toBe(
      'K1PPD1cBEzU'
    );
    expect(extractYouTubeVideoId('https://www.youtube.com/shorts/fJj4ekhYeaE')).toBe(
      'fJj4ekhYeaE'
    );
    expect(extractYouTubeVideoId('https://youtube-nocookie.com/embed/DmoE6Zltmf4')).toBe(
      'DmoE6Zltmf4'
    );
  });

  it('rejects non-YouTube or invalid IDs', () => {
    expect(extractYouTubeVideoId('https://example.com/watch?v=q0MdqJuc46o')).toBeNull();
    expect(extractYouTubeVideoId('https://www.youtube.com/watch?v=short')).toBeNull();
    expect(extractYouTubeVideoId('')).toBeNull();
  });

  it('builds privacy-enhanced youtube-nocookie embed URL', () => {
    expect(buildYouTubeEmbedUrl('DmoE6Zltmf4')).toContain(
      'https://www.youtube-nocookie.com/embed/DmoE6Zltmf4'
    );
  });

  it('ensures every curated video ID in LEARNING_STAGES is a valid 11-char ID', () => {
    for (const stage of LEARNING_STAGES) {
      expect(stage.curatedVideos.length).toBeGreaterThanOrEqual(2);
      for (const video of stage.curatedVideos) {
        expect(extractYouTubeVideoId(video.videoId)).toBe(video.videoId);
      }
    }
  });
});
