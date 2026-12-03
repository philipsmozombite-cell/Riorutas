import os
os.environ.setdefault('KERAS_BACKEND','tensorflow')
import json, joblib, numpy as np, pandas as pd, keras, matplotlib.pyplot as plt
from keras import layers
from sklearn.compose import ColumnTransformer
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from pathlib import Path
import argparse
p=argparse.ArgumentParser(); p.add_argument('--demo',action='store_true'); p.add_argument('--csv',default='viajes.csv'); p.add_argument('--out',default='../riorutas-ml/prediccion/modelos'); a=p.parse_args()
CAT=['origen','destino','tipo_embarcacion','sentido','temporada']; NUM=['distancia_km']
df=pd.read_csv('viajes_demo.csv' if a.demo else a.csv).dropna().copy()
for c in CAT: df[c]=df[c].str.strip().str.lower()
df=df[df.distancia_km.between(1,3000)&df.duracion_horas.between(.01,199.99)]
assert len(df)>=300
print(df.describe(include='all')); out=Path(a.out); out.mkdir(parents=True,exist_ok=True)
df.duracion_horas.hist(); plt.xlabel('Horas'); plt.savefig('distribucion.png'); plt.close()
keras.utils.set_random_seed(42)
Xtr,Xte,ytr,yte=train_test_split(df[CAT+NUM],df.duracion_horas.to_numpy(),test_size=.2,random_state=42)
prep=ColumnTransformer([('cat',OneHotEncoder(handle_unknown='ignore',sparse_output=False),CAT),('num',StandardScaler(),NUM)])
A=prep.fit_transform(Xtr); B=prep.transform(Xte)
model=keras.Sequential([layers.Input(shape=(A.shape[1],)),layers.Dense(64,activation='relu'),layers.Dense(32,activation='relu'),layers.Dense(1)])
model.compile(optimizer='adam',loss='mse',metrics=['mae'])
h=model.fit(A,ytr,validation_split=.2,epochs=300,batch_size=16,verbose=0,callbacks=[keras.callbacks.EarlyStopping(patience=20,restore_best_weights=True)])
yhat=model.predict(B,verbose=0).ravel(); mae=float(np.mean(abs(yte-yhat))); base=float(np.mean(abs(yte-ytr.mean())))
print('MAE modelo:',mae,'MAE base:',base)
plt.plot(h.history['loss'],label='Entrenamiento'); plt.plot(h.history['val_loss'],label='Validación'); plt.legend(); plt.savefig('perdida.png'); plt.close()
plt.scatter(yte,yhat); plt.plot([min(yte),max(yte)],[min(yte),max(yte)],'k--'); plt.xlabel('Real (h)'); plt.ylabel('Predicho (h)'); plt.savefig('real_predicho.png'); plt.close()
model.save(out/'modelo_tiempo.keras'); joblib.dump(prep,out/'preprocesador.joblib'); (out/'metadata.json').write_text(json.dumps(dict(version='1.0',mae_test=round(mae,2),mae_base=round(base,2),filas=len(df),demo=a.demo,rutas_entrenamiento=Xtr[['origen','destino']].drop_duplicates().values.tolist()),indent=2))
