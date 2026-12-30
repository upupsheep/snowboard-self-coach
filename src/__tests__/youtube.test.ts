import { describe, expect, it } from 'vitest';
import {
  buildYouTubeEmbedUrl,
  buildYouTubeWatchUrl,
  extractYouTubeVideoId,
} from '../lib/youtube';
import { GOLDEN_REFERENCES } from '../data/goldenReferences';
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

  it('builds privacy-enhanced youtube-nocookie embed URL with optional start timestamp', () => {
    expect(buildYouTubeEmbedUrl('DmoE6Zltmf4')).toContain(
      'https://www.youtube-nocookie.com/embed/DmoE6Zltmf4'
    );
    expect(buildYouTubeEmbedUrl('lfZo8pI1FJE', 95)).toContain('start=95');
    expect(buildYouTubeWatchUrl('lfZo8pI1FJE', 95)).toContain('&t=95s');
  });

  it('ensures every golden reference across all 8 stages has a valid 11-char YouTube ID', () => {
    for (const stage of LEARNING_STAGES) {
      const ref = GOLDEN_REFERENCES[stage.id];
      expect(ref).toBeDefined();
      expect(extractYouTubeVideoId(ref.videoId)).toBe(ref.videoId);
      expect(ref.startSec).toBeGreaterThanOrEqual(0);
    }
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
