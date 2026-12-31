package com.deliva.manonym.voice;

import java.util.ArrayDeque;
import java.util.Arrays;

/**
 * Speaks a recording again with an invented voice. The same as lib/voice/changer.ts, which
 * explains how it works; the website uses that one. Change both together.
 */
public final class VoiceChanger {
  public static final int SAMPLE_RATE = 16000;

  private static final int HOP = 160;
  private static final int WINDOW = 480;
  private static final int ORDER = 18;
  private static final int BINS = 96;
  private static final double PRE_EMPHASIS = 0.95;
  private static final double NEUTRAL_PITCH = log2(155);
  private static final int PITCH_STEP = 4;
  private static final int PITCH_WINDOW = 160;
  private static final int MIN_LAG = 9;
  private static final int MAX_LAG = 66;
  private static final int PULSE_LENGTH = 64;

  private static final float[][] COS = new float[BINS][ORDER + 1];
  private static final float[][] SIN = new float[BINS][ORDER + 1];
  private static final float[] HANN = new float[WINDOW];
  private static final float[] AVERAGE_TONE = new float[BINS];
  private static final float[] PULSE = new float[PULSE_LENGTH];

  static {
    double[] average = {0, 1.33, -0.76, 0.43, -0.15, 0.69, 0, 0.32};
    for (int bin = 0; bin < BINS; bin++) {
      for (int lag = 0; lag <= ORDER; lag++) {
        COS[bin][lag] = (float) Math.cos(Math.PI * (bin + 0.5) * lag / BINS);
        SIN[bin][lag] = (float) Math.sin(Math.PI * (bin + 0.5) * lag / BINS);
      }
      double sum = 0;
      for (int i = 0; i < average.length; i++)
        sum += average[i] * Math.cos(Math.PI * (bin + 0.5) * i / BINS);
      AVERAGE_TONE[bin] = (float) sum;
    }
    for (int i = 0; i < WINDOW; i++)
      HANN[i] = (float) (0.5 - 0.5 * Math.cos(2 * Math.PI * (i + 0.5) / WINDOW));
    double power = 0;
    for (int n = 0; n < PULSE_LENGTH; n++) {
      double sum = 0;
      for (int tone = 1; tone < PULSE_LENGTH / 2; tone++) {
        double delay = 12 + (tone * 14) / (PULSE_LENGTH / 2.0);
        sum += Math.cos(2 * Math.PI * tone * (n - delay) / PULSE_LENGTH);
      }
      PULSE[n] = (float) sum;
      power += PULSE[n] * PULSE[n];
    }
    for (int n = 0; n < PULSE_LENGTH; n++) PULSE[n] /= (float) Math.sqrt(power);
  }

  private static double log2(double x) {
    return Math.log(x) / Math.log(2);
  }

  /** What to sound like. See VoiceStyle in changer.ts. */
  public static final class Style {
    public final double pitch, melody, size, tilt, breath, pace;
    public final int detail;

    public Style(
        double pitch, double melody, double size, double tilt, double breath, int detail,
        double pace) {
      this.pitch = pitch;
      this.melody = melody;
      this.size = size;
      this.tilt = tilt;
      this.breath = breath;
      this.detail = Math.max(1, Math.min(ORDER, detail));
      this.pace = pace;
    }
  }

  /** Receives the new voice, a little at a time. */
  public interface Output {
    void write(short[] sound, int length);
  }

  private static final class Frame {
    final float[] envelope = new float[BINS];
    double gain, pitch, voicing;
  }

  private final Analyser analyser = new Analyser();
  private final Speaker[] speakers;
  private final short[] block = new short[HOP * 2];

  /** Makes several voices from one recording, so people can still choose afterwards. */
  public VoiceChanger(Style... styles) {
    speakers = new Speaker[styles.length];
    for (int i = 0; i < styles.length; i++) speakers[i] = new Speaker(styles[i]);
  }

  public void push(short[] input, int length, Output[] outputs) {
    for (int i = 0; i < length; i++) {
      if (!analyser.add(input[i] / 32768f)) continue;
      for (int voice = 0; voice < speakers.length; voice++) {
        int size = speakers[voice].speak(analyser.frame, block);
        outputs[voice].write(block, size);
      }
    }
  }

  private static double solve(float[] r, float[] a, float[] k, int order) {
    double error = r[0];
    Arrays.fill(a, 0);
    a[0] = 1;
    float[] previous = new float[ORDER + 1];
    for (int i = 1; i <= order; i++) {
      double sum = r[i];
      for (int j = 1; j < i; j++) sum += (double) a[j] * r[i - j];
      double reflection = error > 0 ? -sum / error : 0;
      k[i - 1] = (float) reflection;
      System.arraycopy(a, 0, previous, 0, a.length);
      for (int j = 1; j < i; j++) a[j] = (float) (previous[j] + reflection * previous[i - j]);
      a[i] = (float) reflection;
      error *= 1 - reflection * reflection;
    }
    return error;
  }

  /** Listens: turns sound into frames. */
  private static final class Analyser {
    final Frame frame = new Frame();
    private final float[] buffer = new float[WINDOW];
    private final float[] shaped = new float[WINDOW];
    private final float[] low = new float[PITCH_WINDOW + MAX_LAG];
    private final float[] scores = new float[MAX_LAG + 2];
    private final float[] r = new float[ORDER + 1];
    private final float[] a = new float[ORDER + 1];
    private final float[] k = new float[ORDER];
    private final double[] smooth = new double[4];
    private int filled = 0;
    private double last = 0;
    private double noise = 1e-7;

    /** True when a new frame is ready. */
    boolean add(float sample) {
      buffer[WINDOW - HOP + filled] = sample;
      if (++filled < HOP) return false;
      read();
      System.arraycopy(buffer, HOP, buffer, 0, WINDOW - HOP);
      filled = 0;
      return true;
    }

    private void read() {
      int added = HOP / PITCH_STEP;
      System.arraycopy(low, added, low, 0, low.length - added);
      double[] s = smooth;
      for (int i = 0, at = low.length - added; i < HOP; i++) {
        s[0] += 0.28 * (buffer[WINDOW - HOP + i] - s[0]);
        s[1] += 0.28 * (s[0] - s[1]);
        s[2] += 0.28 * (s[1] - s[2]);
        s[3] += 0.006 * (s[2] - s[3]);
        if (i % PITCH_STEP == PITCH_STEP - 1) low[at++] = (float) (s[2] - s[3]);
      }

      double before = last;
      double energy = 0;
      for (int i = 0; i < WINDOW; i++) {
        double x = buffer[i];
        shaped[i] = (float) ((x - PRE_EMPHASIS * before) * HANN[i]);
        energy += x * x;
        before = x;
      }
      last = buffer[HOP - 1];
      energy /= WINDOW;
      for (int lag = 0; lag <= ORDER; lag++) {
        double sum = 0;
        for (int i = lag; i < WINDOW; i++) sum += (double) shaped[i] * shaped[i - lag];
        r[lag] = (float) sum;
      }
      r[0] = (float) (r[0] * 1.0005 + 1e-6);

      noise = energy < noise ? energy * 0.3 + noise * 0.7 : noise * 1.004;
      double loud = energy / (noise * 4 + 2e-7);
      frame.gain = loud >= 1 ? 1 : loud * loud;

      double error = solve(r, a, k, ORDER);
      for (int bin = 0; bin < BINS; bin++) {
        double re = 0;
        double im = 0;
        for (int j = 0; j <= ORDER; j++) {
          re += (double) a[j] * COS[bin][j];
          im += (double) a[j] * SIN[bin][j];
        }
        frame.envelope[bin] = (float) (error / (re * re + im * im + 1e-9));
      }
      findPitch();
    }

    private void findPitch() {
      int end = low.length;
      double best = 0;
      double own = 1e-9;
      for (int i = end - PITCH_WINDOW; i < end; i++) own += (double) low[i] * low[i];
      for (int lag = MIN_LAG - 1; lag <= MAX_LAG; lag++) {
        double cross = 0;
        double other = 1e-9;
        for (int i = end - PITCH_WINDOW; i < end; i++) {
          double y = low[i - lag];
          cross += low[i] * y;
          other += y * y;
        }
        scores[lag] = (float) (cross / Math.sqrt(own * other));
        if (lag >= MIN_LAG && scores[lag] > best) best = scores[lag];
      }
      frame.pitch = 0;
      frame.voicing = best;
      if (best < 0.45) return;
      for (int lag = MIN_LAG; lag < MAX_LAG; lag++) {
        double y = scores[lag];
        if (y < best * 0.88 || y < scores[lag - 1] || y < scores[lag + 1]) continue;
        double bend = scores[lag - 1] - 2 * y + scores[lag + 1];
        double shift = bend < 0 ? 0.5 * ((double) scores[lag - 1] - scores[lag + 1]) / bend : 0;
        frame.pitch = (double) SAMPLE_RATE / PITCH_STEP / (lag + shift);
        frame.voicing = y;
        return;
      }
    }
  }

  private static final class Pulse {
    int at = 0;
    final double size;

    Pulse(double size) {
      this.size = size;
    }
  }

  /** Speaks: turns frames into sound. */
  private static final class Speaker {
    private final Style style;
    private final float[] k = new float[ORDER];
    private final float[] target = new float[ORDER];
    private final float[] state = new float[ORDER + 1];
    private final float[] r = new float[ORDER + 1];
    private final float[] a = new float[ORDER + 1];
    private final float[] envelope = new float[BINS];
    private final float[] tone = AVERAGE_TONE.clone();
    private final ArrayDeque<Pulse> pulses = new ArrayDeque<>();
    private int heard = 40;
    private int seed = 1;
    private double owed = 0, gain = 0, phase = 0, period = 100, melody = 0, mean = 0;
    private double weight = 0, voicing = 0, lastNoise = 0, deEmphasis = 0;

    Speaker(Style style) {
      this.style = style;
    }

    private double origin(int bin) {
      double own = weight > 20 ? Math.pow(2, 0.45 * (mean - NEUTRAL_PITCH)) : 1;
      double at = (bin + 0.5) / BINS;
      double scale = (style.size / own) * (1 + style.tilt * (0.5 - at));
      return Math.min(BINS - 1.001, Math.max(0, at / scale * BINS - 0.5));
    }

    private double random() {
      seed = seed * 1664525 + 1013904223;
      return seed / 2147483648.0;
    }

    private void recolour(Frame frame) {
      double level = 0;
      for (int bin = 0; bin < BINS; bin++) {
        envelope[bin] = (float) Math.log(frame.envelope[bin] + 1e-12);
        level += envelope[bin] / (double) BINS;
      }
      if (frame.gain > 0.9) {
        heard = Math.min(400, heard + 1);
        for (int bin = 0; bin < BINS; bin++)
          tone[bin] += (float) ((envelope[bin] - level - tone[bin]) / heard);
      }
      for (int bin = 0; bin < BINS; bin++)
        envelope[bin] = (float) Math.exp((double) envelope[bin] - tone[bin] + AVERAGE_TONE[bin]);
    }

    /** Fills `out` with the sound of one frame and returns its length. */
    int speak(Frame frame, short[] out) {
      recolour(frame);
      owed += HOP / style.pace;
      int length = Math.min(out.length, (int) owed);
      owed -= length;

      double[] sums = new double[ORDER + 1];
      for (int bin = 0; bin < BINS; bin++) {
        double from = origin(bin);
        int i = (int) from;
        double value = envelope[i] + ((double) envelope[i + 1] - envelope[i]) * (from - i);
        for (int lag = 0; lag <= ORDER; lag++) sums[lag] += value * COS[bin][lag];
      }
      for (int lag = 0; lag <= ORDER; lag++) r[lag] = (float) (sums[lag] / BINS);
      r[0] = (float) (r[0] * 1.0005 + 1e-9);
      Arrays.fill(target, 0);
      double error = solve(r, a, target, style.detail);
      double nextGain = frame.gain * Math.sqrt(Math.max(0, error) / (WINDOW * 0.375));

      boolean voiced = frame.pitch > 0;
      if (voiced) {
        double height = log2(frame.pitch);
        weight = Math.min(150, weight + 1);
        mean += (height - mean) / Math.max(1, weight);
        double wanted = Math.max(-0.7, Math.min(0.7, height - mean)) * style.melody;
        melody += 0.35 * (wanted - melody);
      }
      double nextVoicing = voiced ? Math.min(1, Math.max(0, (frame.voicing - 0.4) / 0.4)) : 0;
      double nextPeriod = SAMPLE_RATE / (style.pitch * Math.pow(2, melody));

      for (int n = 0; n < length; n++) {
        double t = 1.0 / (length - n);
        gain += (nextGain - gain) * t;
        voicing += (nextVoicing - voicing) * t;
        period += (nextPeriod - period) * t;

        double voice = 0;
        if (++phase >= period) {
          phase -= period;
          pulses.add(new Pulse(Math.sqrt(period) * (1 + 0.06 * random())));
        }
        for (Pulse pulse : pulses) voice += PULSE[pulse.at++] * pulse.size;
        if (!pulses.isEmpty() && pulses.peek().at >= PULSE_LENGTH) pulses.remove();

        double white = random() * 1.732;
        double high = (white - lastNoise) * 0.7071;
        lastNoise = white;
        double air = style.breath + 0.12;
        double source =
            voicing * (voice * (1 - air * 0.5) + high * air) + (1 - voicing) * white;

        double forward = source * gain;
        for (int i = ORDER - 1; i >= 0; i--) {
          k[i] += (float) ((target[i] - k[i]) * t);
          forward -= (double) k[i] * state[i];
          state[i + 1] = (float) (state[i] + k[i] * forward);
        }
        state[0] = (float) forward;
        deEmphasis = forward + PRE_EMPHASIS * deEmphasis;

        double x = deEmphasis * 1.1;
        double size = Math.abs(x);
        if (size >= 0.6) x = Math.signum(x) * (0.6 + 0.4 * Math.tanh((size - 0.6) / 0.4));
        out[n] = (short) (32767 * x);
      }
      return length;
    }
  }
}
