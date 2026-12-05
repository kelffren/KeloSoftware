# Regenerates melotts-split-golden.json from the upstream MeloTTS source (pure Python, no ML dependencies needed):
#   python3 generate-golden.py "../../../../Tecnologías para Despiezar/MeloTTS/melo/split_utils.py" > melotts-split-golden.json
import json, re, sys
src = open(sys.argv[1], encoding='utf8').read()
src = src.split("if __name__ == '__main__':")[0]
src = "\n".join(l for l in src.splitlines() if not re.match(r'^import (numpy|soundfile|torchaudio|os|glob)', l))
ns = {}
exec(src, ns)
cases = [
  "¡Claro! ¿En qué tema te gustaría que te hable en español? Puedo proporcionarte información o conversar contigo sobre una amplia variedad de temas, desde cultura y comida hasta viajes y tecnología. ¿Tienes alguna preferencia en particular?",
  "I didn’t know what to do. I said please kill her because it would be better than being kidnapped,” Ben, whose surname CNN is not using for security concerns, said on Wednesday. “It’s a nightmare. I said ‘please kill her, don’t take her there.’",
  "Bien sûr ! En quelle matière voudriez-vous que je vous parle en français ? Je peux vous fournir des informations ou discuter avec vous sur une grande variété de sujets.",
  "Hola.",
  "",
  "...!!!",
  "Una frase sin puntuación final",
  "Reunión a las 10 (sala B) con «Ventas» y [Marketing]. ¿Listo?\n\nSí!!! Vamos...",
  "Lista: uno, dos, tres. Luego \"una cita larga, con comas, dentro\" y fin.",
  " ".join(["Palabra"] * 160) + ". " + "Otra oración bastante larga que sigue después del bloque sin pausas, para forzar el corte por longitud máxima. " * 6,
  "Emoji 🎉 al inicio. Después 👍 texto normal, y un cierre 🙂!",
  "第一句。第二句！第三句？",
]
out = []
for c in cases:
  out.append({"input": c, "latin": ns['split_sentences_latin'](c), "small": ns['txtsplit'](c, 40, 80)})
print(json.dumps(out, ensure_ascii=False, indent=1))
