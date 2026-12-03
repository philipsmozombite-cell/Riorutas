package pe.riorutas.vision
import android.content.Context
import android.graphics.Bitmap
import org.tensorflow.lite.Interpreter
import java.io.FileInputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.nio.channels.FileChannel
class ClasificadorEmbarcaciones(context: Context) {
 private val etiquetas = context.assets.open("labels.txt").bufferedReader().use { it.readLines() }.filter { it.isNotBlank() }.map { it.substringAfter(' ').trim() }
 private val interprete = Interpreter(context.assets.openFd("model_unquant.tflite").use { fd -> FileInputStream(fd.fileDescriptor).channel.use { it.map(FileChannel.MapMode.READ_ONLY,fd.startOffset,fd.declaredLength) } })
 @Synchronized fun clasificar(foto: Bitmap): Pair<String,Float> {
  val lado=minOf(foto.width,foto.height)
  val recorte=Bitmap.createBitmap(foto,(foto.width-lado)/2,(foto.height-lado)/2,lado,lado)
  val img=Bitmap.createScaledBitmap(recorte,224,224,true)
  val entrada=ByteBuffer.allocateDirect(224*224*3*4).order(ByteOrder.nativeOrder())
  val pixeles=IntArray(224*224);img.getPixels(pixeles,0,224,0,0,224,224)
  for(p in pixeles){entrada.putFloat(((p shr 16 and 255)-127.5f)/127.5f);entrada.putFloat(((p shr 8 and 255)-127.5f)/127.5f);entrada.putFloat(((p and 255)-127.5f)/127.5f)}
  entrada.rewind();val salida=Array(1){FloatArray(etiquetas.size)};interprete.run(entrada,salida)
  val i=salida[0].indices.maxBy { salida[0][it] };return etiquetas[i] to salida[0][i]
 }
 @Synchronized fun cerrar()=interprete.close()
}
