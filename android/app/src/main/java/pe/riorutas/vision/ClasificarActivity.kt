package pe.riorutas.vision
import android.graphics.BitmapFactory
import android.os.Bundle
import androidx.appcompat.app.AppCompatActivity
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.viewModels
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import pe.riorutas.databinding.ActivityClasificarBinding
class ClasificarActivity:AppCompatActivity(){
 private lateinit var binding:ActivityClasificarBinding
 private var clasificador:ClasificadorEmbarcaciones?=null
 private val vm:VisionViewModel by viewModels()
 private val elegirFoto=registerForActivityResult(ActivityResultContracts.PickVisualMedia()){uri ->
  if(uri!=null){binding.btnElegir.isEnabled=false;lifecycleScope.launch {
   try {val foto=withContext(Dispatchers.IO){contentResolver.openInputStream(uri).use{BitmapFactory.decodeStream(it)}} ?: error("Imagen inválida")
    binding.imgFoto.setImageBitmap(foto)
    val (tipo,conf)=withContext(Dispatchers.Default){requireNotNull(clasificador).clasificar(foto)}
    binding.txtResultado.text="%s · %.0f %%".format(tipo,conf*100)
    try{vm.registrar(tipo,conf)}catch(e:Exception){binding.txtResultado.append("\nNo se guardó el resultado")}
   }catch(e:Exception){binding.txtResultado.text=e.message ?: "Error al clasificar"}finally{binding.btnElegir.isEnabled=true}
  }}
 }
 override fun onCreate(savedInstanceState:Bundle?){super.onCreate(savedInstanceState);binding=ActivityClasificarBinding.inflate(layoutInflater);setContentView(binding.root)
  try{clasificador=ClasificadorEmbarcaciones(this)}catch(e:Exception){binding.txtResultado.text="Falta exportar el modelo de Teachable Machine";binding.btnElegir.isEnabled=false}
  binding.btnElegir.setOnClickListener{elegirFoto.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))}
 }
 override fun onDestroy(){clasificador?.cerrar();super.onDestroy()}
}
