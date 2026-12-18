/**
 * The microphone as the diarization agent wants it: 16 kHz, mono, 16-bit little-endian PCM, one frame at a time.
 * The AudioWorklet below runs on the audio thread and posts each captured frame to the page.
 */
export const PCM_WORKLET_CODE = `
class PcmCaptureProcessor extends AudioWorkletProcessor {
  process(inputs) {
    const channel = inputs[0]?.[0];
    if (channel && channel.length > 0) {
      const copy = new Float32Array(channel);
      this.port.postMessage(copy, [copy.buffer]);
    }
    return true;
  }
}
registerProcessor("pcm-capture-processor", PcmCaptureProcessor);
`;

export function float32ToPcm16(samples: Float32Array): ArrayBuffer {
  const pcm = new Int16Array(samples.length);
  for (let index = 0; index < samples.length; index++) {
    const clamped = Math.max(-1, Math.min(1, samples[index]));
    pcm[index] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  return pcm.buffer;
}

export interface Turn {
  speaker: string;
  text: string;
}

const LABEL = /^\s*(doctor|dr\.?|patient|speaker\s*\d+)\s*:\s*(.*)$/i;

const speakerName = (raw: string): string => {
  const lower = raw.toLowerCase();
  if (lower === "doctor" || lower.startsWith("dr")) return "Doctor";
  if (lower === "patient") return "Patient";
  return raw.replace(/\s+/g, " ").replace(/^./, (letter) => letter.toUpperCase());
};

/** "Doctor: ...\nPatient: ..." into turns. A line with no speaker continues the turn before it. */
export function parseConversation(raw: string): Turn[] {
  const turns: Turn[] = [];
  for (const line of raw.split(/\r?\n/)) {
    const labelled = LABEL.exec(line);
    if (labelled) {
      turns.push({ speaker: speakerName(labelled[1]), text: labelled[2].trim() });
    } else if (line.trim()) {
      const last = turns[turns.length - 1];
      if (last) last.text = `${last.text} ${line.trim()}`.trim();
      else turns.push({ speaker: "Speaker", text: line.trim() });
    }
  }
  return turns.filter((turn) => turn.text);
}
