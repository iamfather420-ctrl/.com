import { FaceDetectorVisionProvider } from './faceDetectorVisionProvider';
import { HeuristicVisionProvider } from './heuristicVisionProvider';
import { getNativeFaceDetector, type VisionProvider } from './visionProvider';

export function selectVisionProvider(
  injected?: VisionProvider
): VisionProvider {
  if (injected) return injected;
  const detector = getNativeFaceDetector();
  if (detector) return new FaceDetectorVisionProvider(detector);
  return new HeuristicVisionProvider();
}
