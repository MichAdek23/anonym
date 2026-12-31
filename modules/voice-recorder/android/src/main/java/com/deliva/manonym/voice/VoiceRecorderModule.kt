package com.deliva.manonym.voice

import android.annotation.SuppressLint
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.net.Uri
import android.os.Process
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import java.io.BufferedOutputStream
import java.io.File
import java.io.FileOutputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.abs
import kotlin.math.max

class StyleRecord : Record {
  @Field var pitch: Double = 130.0
  @Field var melody: Double = 0.3
  @Field var size: Double = 1.0
  @Field var tilt: Double = 0.0
  @Field var breath: Double = 0.1
  @Field var detail: Int = 15
  @Field var pace: Double = 1.0

  fun toStyle() = VoiceChanger.Style(pitch, melody, size, tilt, breath, detail, pace)
}

class RecorderException(message: String) : CodedException("ERR_VOICE_RECORDER", message, null)

/** One changed voice, kept in memory until it is sent or thrown away. */
private class Track : VoiceChanger.Output {
  private var sound = ShortArray(VoiceChanger.SAMPLE_RATE * 10)
  var length = 0
    private set

  override fun write(block: ShortArray, size: Int) {
    if (length + size > sound.size) sound = sound.copyOf(sound.size * 2)
    System.arraycopy(block, 0, sound, length, size)
    length += size
  }

  fun save(file: File) {
    file.parentFile?.mkdirs()
    val header = ByteBuffer.allocate(44).order(ByteOrder.LITTLE_ENDIAN)
    header.put("RIFF".toByteArray()).putInt(36 + length * 2).put("WAVEfmt ".toByteArray())
    header.putInt(16).putShort(1).putShort(1)
    header.putInt(VoiceChanger.SAMPLE_RATE).putInt(VoiceChanger.SAMPLE_RATE * 2)
    header.putShort(2).putShort(16).put("data".toByteArray()).putInt(length * 2)
    val body = ByteBuffer.allocate(length * 2).order(ByteOrder.LITTLE_ENDIAN)
    body.asShortBuffer().put(sound, 0, length)
    BufferedOutputStream(FileOutputStream(file)).use {
      it.write(header.array())
      it.write(body.array())
    }
  }

  fun clear() {
    sound.fill(0)
    length = 0
  }
}

private class Session(styles: List<VoiceChanger.Style>) {
  val tracks = Array(styles.size) { Track() }
  val changer = VoiceChanger(*styles.toTypedArray())

  @Volatile var recording = true
  var thread: Thread? = null
}

/**
 * Records with the voice changed on the way in. The real voice is only ever in a buffer of
 * a tenth of a second, which is overwritten: it is not stored, and JavaScript never gets it.
 */
class VoiceRecorderModule : Module() {
  private var session: Session? = null

  override fun definition() = ModuleDefinition {
    Name("VoiceRecorder")

    Events("onProgress", "onInterrupted")

    AsyncFunction("start") { styles: List<StyleRecord> ->
      end(discard = true)
      start(styles.map { it.toStyle() })
    }

    AsyncFunction("stop") {
      end(discard = false)
    }

    AsyncFunction("save") { voice: Int, uri: String ->
      val track = session?.takeIf { !it.recording }?.tracks?.getOrNull(voice)
        ?: throw RecorderException("There is no finished recording")
      val path = Uri.parse(uri).path ?: throw RecorderException("Not a file: $uri")
      track.save(File(path))
    }

    AsyncFunction("discard") {
      end(discard = true)
    }

    OnActivityEntersBackground {
      if (session?.recording == true) {
        end(discard = false)
        sendEvent("onInterrupted", emptyMap<String, Any>())
      }
    }

    OnDestroy {
      end(discard = true)
    }
  }

  // JavaScript asks for the permission before it starts a recording.
  @SuppressLint("MissingPermission")
  private fun start(styles: List<VoiceChanger.Style>) {
    val rate = VoiceChanger.SAMPLE_RATE
    val block = rate / 10
    val smallest = AudioRecord.getMinBufferSize(
      rate, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT
    )
    val microphone = try {
      AudioRecord(
        MediaRecorder.AudioSource.MIC, rate, AudioFormat.CHANNEL_IN_MONO,
        AudioFormat.ENCODING_PCM_16BIT, max(smallest, block * 8)
      )
    } catch (error: Exception) {
      throw RecorderException("The microphone is not available")
    }
    if (microphone.state != AudioRecord.STATE_INITIALIZED) {
      microphone.release()
      throw RecorderException("The microphone is not available")
    }
    microphone.startRecording()
    if (microphone.recordingState != AudioRecord.RECORDSTATE_RECORDING) {
      microphone.release()
      throw RecorderException("Another app is using the microphone")
    }

    val current = Session(styles)
    session = current
    current.thread = Thread({
      Process.setThreadPriority(Process.THREAD_PRIORITY_URGENT_AUDIO)
      val input = ShortArray(block)
      var heard = 0
      try {
        while (current.recording) {
          val count = microphone.read(input, 0, input.size)
          if (count < 0) break
          var peak = 0
          for (i in 0 until count) peak = max(peak, abs(input[i].toInt()))
          current.changer.push(input, count, current.tracks)
          heard += count
          if (current.recording) {
            sendEvent(
              "onProgress",
              mapOf("level" to peak / 32768.0, "duration" to heard * 1000.0 / rate)
            )
          }
        }
      } finally {
        input.fill(0)
        try {
          microphone.stop()
        } catch (_: IllegalStateException) {
          // It had already stopped.
        }
        microphone.release()
      }
    }, "voice-recorder").apply { start() }
  }

  @Synchronized
  private fun end(discard: Boolean) {
    val current = session ?: return
    current.recording = false
    current.thread?.join(1500)
    current.thread = null
    if (discard) {
      current.tracks.forEach { it.clear() }
      session = null
    }
  }
}
