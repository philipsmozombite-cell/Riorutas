package pe.riorutas.vision
import androidx.lifecycle.ViewModel
class VisionViewModel: ViewModel() { private val repo=VisionRepository(); suspend fun registrar(tipo:String,conf:Float)=repo.registrar(ClasificacionDto(tipo,conf)) }
