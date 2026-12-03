import { useState } from 'preact/hooks';
import { useLocation } from 'wouter';
import { PESOS_DEFAULT, normalizar, type Pesos } from '../../lib/pesos';
import { FormAnalizar } from '../../components/form-analizar/FormAnalizar';
import { SlidersPesos } from '../../components/sliders-pesos/SlidersPesos';

export function AnalizarPage() {
  const [, nav] = useLocation();
  const [pesos, setPesos] = useState<Pesos>(PESOS_DEFAULT);
  const [aviso, setAviso] = useState('');
  async function extraer(url: string) {
    const { postExtract } = await import('../../lib/api');
    const r = await postExtract(url);
    if (!r.ok) {
      setAviso('No pudimos leer ese enlace. Carga los datos manualmente.');
      return;
    }
    sessionStorage.setItem('vivienrank:pesos', JSON.stringify(normalizar(pesos)));
    sessionStorage.setItem('vivienrank:extraido', JSON.stringify(r));
    nav('/ficha');
  }
  return (
    <div class="analizar">
      <header class="analizar-header">
        <p class="wordmark">VIVIENRANK</p>
        <span class="gold-rule" aria-hidden="true" />
        <p class="city">Medellín</p>
      </header>
      <main class="page">
        <h1>¿Vale lo que piden?</h1>
        <p class="sub">Audita el inmueble frente a los datos oficiales de Medellín antes de visitarlo.</p>
        <FormAnalizar onExtraer={extraer} />
        {aviso && <p class="aviso">{aviso}</p>}
        <SlidersPesos pesos={pesos} onChange={(p) => setPesos(normalizar(p))} />
        <p class="precision-note">Sin dirección exacta el análisis usa el polígono del barrio y lo indica en la ficha.</p>
      </main>
    </div>
  );
}
import './AnalizarPage.css';
