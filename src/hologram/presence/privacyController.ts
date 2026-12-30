/**
 * Independent camera/mic privacy controls.
 * Sensors stop on revoke, toggle-off, and page hide.
 * Frames are processed locally and never transmitted.
 */

import type { PermissionState, PresencePrivacyState } from './types';

export interface PrivacyControllerOptions {
  getUserMedia?: (constraints: MediaStreamConstraints) => Promise<MediaStream>;
  now?: () => number;
}

export interface SensorStartResult {
  camera: PermissionState;
  mic: PermissionState;
  stream: MediaStream | null;
}

const CAMERA_CONSTRAINTS: MediaTrackConstraints = {
  facingMode: 'user',
  width: { ideal: 320 },
  height: { ideal: 240 },
  frameRate: { ideal: 12, max: 15 },
};

const MIC_CONSTRAINTS: MediaTrackConstraints = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
};

export class DaisyPrivacyController {
  private cameraEnabled = false;
  private micEnabled = false;
  private autoConversation = false;
  private pageHidden = false;
  private stream: MediaStream | null = null;
  private cameraPermission: PermissionState = 'unknown';
  private micPermission: PermissionState = 'unknown';
  private readonly getUserMediaImpl?: (
    constraints: MediaStreamConstraints
  ) => Promise<MediaStream>;
  public transmittedFrames = 0;
  public persistedBiometrics = 0;

  constructor(options: PrivacyControllerOptions = {}) {
    this.getUserMediaImpl = options.getUserMedia;
  }

  public getStream(): MediaStream | null {
    return this.stream;
  }

  public snapshot(): PresencePrivacyState {
    return {
      cameraEnabled: this.cameraEnabled,
      micEnabled: this.micEnabled,
      autoConversation: this.autoConversation,
      cameraActive: Boolean(this.stream?.getVideoTracks().some((t) => t.readyState === 'live')),
      micActive: Boolean(this.stream?.getAudioTracks().some((t) => t.readyState === 'live')),
      pageHidden: this.pageHidden,
    };
  }

  public permissions(): { camera: PermissionState; mic: PermissionState } {
    return { camera: this.cameraPermission, mic: this.micPermission };
  }

  public setAutoConversation(enabled: boolean): void {
    this.autoConversation = enabled;
  }

  public async setCameraEnabled(enabled: boolean): Promise<SensorStartResult> {
    this.cameraEnabled = enabled;
    if (!enabled) this.stopTracks('video');
    return this.syncStream();
  }

  public async setMicEnabled(enabled: boolean): Promise<SensorStartResult> {
    this.micEnabled = enabled;
    if (!enabled) this.stopTracks('audio');
    return this.syncStream();
  }

  public async setPageHidden(hidden: boolean): Promise<void> {
    this.pageHidden = hidden;
    if (hidden) this.stopAll();
    else await this.syncStream();
  }

  public stopAll(): void {
    this.stopTracks('video');
    this.stopTracks('audio');
    if (this.stream) {
      for (const track of this.stream.getTracks()) track.stop();
    }
    this.stream = null;
  }

  public revoke(): void {
    this.cameraEnabled = false;
    this.micEnabled = false;
    this.cameraPermission = 'denied';
    this.micPermission = 'denied';
    this.stopAll();
  }

  /** Privacy invariant: this controller never uploads frames. */
  public assertNoFrameTransmission(): void {
    if (this.transmittedFrames !== 0 || this.persistedBiometrics !== 0) {
      throw new Error('Presence processing transmitted or persisted biometric data.');
    }
  }

  private async syncStream(): Promise<SensorStartResult> {
    if (this.pageHidden || (!this.cameraEnabled && !this.micEnabled)) {
      this.stopAll();
      return {
        camera: this.cameraPermission,
        mic: this.micPermission,
        stream: this.stream,
      };
    }

    const gum =
      this.getUserMediaImpl ??
      (typeof navigator !== 'undefined'
        ? navigator.mediaDevices?.getUserMedia.bind(navigator.mediaDevices)
        : undefined);
    if (!gum) {
      if (this.cameraEnabled) this.cameraPermission = 'denied';
      if (this.micEnabled) this.micPermission = 'denied';
      return { camera: this.cameraPermission, mic: this.micPermission, stream: null };
    }

    try {
      this.stopAll();
      const stream = await gum({
        video: this.cameraEnabled ? CAMERA_CONSTRAINTS : false,
        audio: this.micEnabled ? MIC_CONSTRAINTS : false,
      });
      this.stream = stream;
      if (this.cameraEnabled) this.cameraPermission = 'granted';
      if (this.micEnabled) this.micPermission = 'granted';
    } catch {
      if (this.cameraEnabled) this.cameraPermission = 'denied';
      if (this.micEnabled) this.micPermission = 'denied';
      this.stream = null;
    }

    return {
      camera: this.cameraPermission,
      mic: this.micPermission,
      stream: this.stream,
    };
  }

  private stopTracks(kind: 'video' | 'audio'): void {
    if (!this.stream) return;
    const tracks =
      kind === 'video' ? this.stream.getVideoTracks() : this.stream.getAudioTracks();
    for (const track of tracks) track.stop();
  }
}

export function micConstraintsForTests(): MediaTrackConstraints {
  return { ...MIC_CONSTRAINTS };
}
