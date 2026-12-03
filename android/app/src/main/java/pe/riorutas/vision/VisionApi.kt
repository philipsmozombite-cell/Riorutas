package pe.riorutas.vision
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import retrofit2.http.Body
import retrofit2.http.POST
data class ClasificacionDto(val tipo:String,val confianza:Float,val origen:String="android")
interface VisionApi { @POST("api/clasificaciones/") suspend fun registrar(@Body c:ClasificacionDto):ClasificacionDto }
class VisionRepository { private val api=Retrofit.Builder().baseUrl("http://10.0.2.2:8000/").addConverterFactory(GsonConverterFactory.create()).build().create(VisionApi::class.java); suspend fun registrar(c:ClasificacionDto)=api.registrar(c) }
