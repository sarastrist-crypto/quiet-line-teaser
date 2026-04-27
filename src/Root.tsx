import { Composition, staticFile } from 'remotion';
import { getAudioDurationInSeconds } from '@remotion/media-utils';
import { QuietLineShort } from './Composition';

const FPS = 30;
const WIDTH = 1080;
const HEIGHT = 1920;

export const Root: React.FC = () => {
  return (
    <>
      <Composition
        id="QuietLineShort"
        component={QuietLineShort}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        // Default duration is overridden by calculateMetadata once the audio file exists.
        durationInFrames={FPS * 135}
        calculateMetadata={async () => {
          try {
            const audioDuration = await getAudioDurationInSeconds(
              staticFile('audio.mp3'),
            );
            // Add half a second of trailing breath at the end.
            return {
              durationInFrames: Math.ceil((audioDuration + 0.5) * FPS),
            };
          } catch {
            // If audio.mp3 doesn't exist yet (first preview before generation),
            // fall back to the default duration so the studio still loads.
            return {};
          }
        }}
      />
    </>
  );
};
