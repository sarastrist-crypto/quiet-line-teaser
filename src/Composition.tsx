import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  Easing,
} from 'remotion';
import { segments, totalWordCount } from './segments';

// Each segment gets a slice of the audio duration proportional to its
// word count. Image cuts crossfade across a short overlap between segments.

const CROSSFADE_FRAMES = 18; // 0.6s at 30fps
const KEN_BURNS_ZOOM = 0.08; // 8% zoom over the segment's duration
const VIGNETTE = true;

interface SegmentTiming {
  index: number;
  imageFile: string;
  startFrame: number;
  durationFrames: number;
  isFirst: boolean;
  isLast: boolean;
}

const computeTimings = (totalFrames: number): SegmentTiming[] => {
  let cursor = 0;
  const timings: SegmentTiming[] = [];
  segments.forEach((seg, i) => {
    const isLast = i === segments.length - 1;
    let durationFrames: number;
    if (isLast) {
      durationFrames = totalFrames - cursor;
    } else {
      durationFrames = Math.round(
        (seg.wordCount / totalWordCount) * totalFrames,
      );
    }
    timings.push({
      index: i,
      imageFile: seg.imageFile,
      startFrame: cursor,
      durationFrames,
      isFirst: i === 0,
      isLast,
    });
    cursor += durationFrames;
  });
  return timings;
};

// IMPORTANT: useCurrentFrame() inside a Sequence already returns the frame
// RELATIVE to that Sequence's start. Do not subtract startFrame here — that
// produces negative values for all sequences past the first, which makes
// the fade-in interpolation clamp to 0 and hides the image entirely.
const ImageCard: React.FC<{
  src: string;
  durationFrames: number;
  isFirst: boolean;
  isLast: boolean;
}> = ({ src, durationFrames, isFirst, isLast }) => {
  const frame = useCurrentFrame();

  const scale = interpolate(
    frame,
    [0, durationFrames],
    [1, 1 + KEN_BURNS_ZOOM],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.ease),
    },
  );

  const fadeIn = isFirst
    ? 1
    : interpolate(frame, [0, CROSSFADE_FRAMES], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
  const fadeOut = isLast
    ? 1
    : interpolate(
        frame,
        [durationFrames - CROSSFADE_FRAMES, durationFrames],
        [1, 0],
        {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        },
      );
  const opacity = Math.min(fadeIn, fadeOut);

  return (
    <AbsoluteFill style={{ opacity }}>
      <AbsoluteFill
        style={{
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
        }}
      >
        <Img
          src={staticFile(src)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const QuietLineShort: React.FC = () => {
  const { durationInFrames } = useVideoConfig();
  const timings = computeTimings(durationInFrames);

  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      {timings.map((t) => (
        <Sequence
          key={t.index}
          from={t.startFrame}
          durationInFrames={t.durationFrames + CROSSFADE_FRAMES}
        >
          <ImageCard
            src={t.imageFile}
            durationFrames={t.durationFrames}
            isFirst={t.isFirst}
            isLast={t.isLast}
          />
        </Sequence>
      ))}

      {VIGNETTE && (
        <AbsoluteFill
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)',
            pointerEvents: 'none',
          }}
        />
      )}

      <Audio src={staticFile('audio.mp3')} />
    </AbsoluteFill>
  );
};
