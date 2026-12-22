// Cada misión aporta una conversación y una situación de transferencia.
// Los corchetes delimitan la pieza que se practica, sin depender de su posición.
export const scenes = [
 ['El regalo perfecto','Is this a gift?','¿Es un regalo?','Gift es el objeto que regalas. Present no siempre significa presente.','Could you [wrap] it, please?','¿Podría envolverlo, por favor?','Tras could you va el verbo sin to. It sustituye al regalo.','Do you sell wrapping paper?','¿Venden papel de regalo?'],
 ['Una mesa para dos','Do you have a reservation?','¿Tiene reserva?','Reservation es una reserva hecha con antelación.','It is [under] my last name.','Está a mi apellido.','Para indicar a nombre de quién está la reserva se dice under.','The table is under Rosa’s name.','La mesa está a nombre de Rosa.'],
 ['Dos por uno','Are these on sale?','¿Estos están en oferta?','On sale indica una rebaja. For sale solo significa que algo se vende.','Buy one and [get] one free.','Compre uno y llévese otro gratis.','Get indica lo que recibes. Free al final indica que no tiene costo.','The second one is half price.','El segundo cuesta la mitad.'],
 ['En la cafetería','Would you like any milk?','¿Quiere leche?','Would you like es una forma cortés de ofrecer algo.','Just a [little] oat milk, please.','Solo un poco de leche de avena, por favor.','A little expresa una cantidad pequeña de líquido. Para objetos contables usa a few.','Can I have a little sugar?','¿Me da un poco de azúcar?'],
 ['El tren correcto','Which train goes downtown?','¿Qué tren va al centro?','Which te pide elegir entre varias opciones. Downtown ya indica el destino.','Take the [next] express train.','Tome el próximo tren expreso.','Next identifica el que viene. En inglés va delante del tipo de tren.','Get off at the next stop.','Bájese en la próxima parada.'],
 ['Cambio de turno','Can you cover my shift?','¿Puedes cubrir mi turno?','Cover a shift es trabajar en lugar de otra persona.','I can [stay] until six.','Puedo quedarme hasta las seis.','Until marca el límite de tiempo. Stay significa permanecer en el lugar.','I can work until noon.','Puedo trabajar hasta el mediodía.'],
 ['Una entrega','Where should I leave it?','¿Dónde debo dejarlo?','Should pide una indicación. Leave aquí significa dejar un objeto.','Leave it [by] the door.','Déjelo junto a la puerta.','By delante de un lugar significa al lado de. No implica atravesar la puerta.','Wait by the elevator.','Espere junto al ascensor.'],
 ['La vacante','Are you available on weekends?','¿Tiene disponibilidad los fines de semana?','Available habla de tu disponibilidad, no de tus habilidades.','I am [free] on Saturdays.','Tengo libres los sábados.','Free aplicado a tu horario significa disponible. Saturdays en plural indica costumbre.','Are you free on Friday?','¿Tienes libre el viernes?'],
 ['Tu entrevista','What are your strengths?','¿Cuáles son sus fortalezas?','Strengths en una entrevista se refiere a las cosas que haces bien.','I work [well] under pressure.','Trabajo bien bajo presión.','Well describe cómo trabajas. Good serviría para describir a un buen empleado.','She works well with others.','Ella trabaja bien con los demás.'],
 ['Primer descanso','Where is the break room?','¿Dónde está la sala de descanso?','Break aquí es una pausa. Room nombra el espacio para hacerla.','It is [across] from the office.','Está frente a la oficina.','Across from sitúa dos lugares en lados opuestos de un espacio.','The bank is across from the park.','El banco está frente al parque.'],
 ['Antes de cerrar','Have you locked the door?','¿Has cerrado la puerta con llave?','Lock significa cerrar con llave. Close solo indica cerrar.','I have [already] checked it.','Ya lo revisé.','Already señala que la acción ya ocurrió. Colócalo entre have y el participio.','We have already paid.','Ya hemos pagado.'],
 ['Pide una aclaración','Did you catch that?','¿Entendiste lo que dije?','Catch puede significar captar lo que se dijo.','Please [write] it down for me.','Por favor, anótamelo.','En write it down el pronombre it va entre el verbo y down.','Can you write down the price?','¿Puedes anotar el precio?'],
 ['Horas extra','Did you work overtime?','¿Hiciste horas extra?','Overtime es tiempo trabajado fuera de tu jornada normal.','I worked two [extra] hours.','Trabajé dos horas extra.','Extra se coloca entre la cantidad y la unidad de tiempo.','I need ten extra minutes.','Necesito diez minutos más.'],
 ['Entrega en equipo','When is the report due?','¿Para cuándo hay que entregar el informe?','Due señala la fecha límite de una entrega.','It is due [by] Friday.','Hay que entregarlo a más tardar el viernes.','By significa que puedes terminar antes de la fecha o en esa fecha.','Please call me by five.','Llámame a más tardar a las cinco.'],
 ['Una fuga en casa','Where is the leak?','¿Dónde está la fuga?','Leak es una fuga de agua o de otro líquido.','It is [under] the sink.','Está debajo del fregadero.','Under indica una posición más baja. Sink es el fregadero, no el grifo.','The key is under the mat.','La llave está debajo del tapete.'],
 ['En el probador','How does it fit?','¿Cómo te queda?','Fit pregunta por la talla o el ajuste de una prenda.','It feels [too] tight.','Me queda demasiado ajustado.','Too antes de un adjetivo marca un exceso. No es lo mismo que very.','These shoes are too small.','Estos zapatos son demasiado pequeños.'],
 ['En la farmacia','How often should I take it?','¿Con qué frecuencia debo tomarlo?','How often pregunta por frecuencia. How much preguntaría por cantidad.','Please [check] with the pharmacist.','Por favor, consulte al farmacéutico.','Check with una persona significa consultarle antes de actuar.','Let me check with my doctor.','Déjeme consultar a mi médico.'],
 ['Una llamada perdida','May I speak to Alex?','¿Podría hablar con Alex?','May I es una manera formal de pedir permiso.','Can you [hold] for a moment?','¿Puede esperar un momento en línea?','En una llamada, hold pide esperar sin colgar.','Please hold the line.','Por favor, no cuelgue.'],
 ['El reembolso','Do you still have the receipt?','¿Aún tiene el recibo?','Still pregunta si algo sigue siendo cierto. La p de receipt no suena.','I have a [digital] copy.','Tengo una copia digital.','Digital describe la copia. En inglés el adjetivo suele ir antes del sustantivo.','Can you email me a copy?','¿Puede enviarme una copia por correo?'],
 ['Un día complicado','Why were you late?','¿Por qué llegaste tarde?','Were sitúa la pregunta en el pasado y concuerda con you.','I [missed] the last bus.','Perdí el último autobús.','Missed significa que no llegaste a tiempo. Lost sugeriría que no encuentras algo.','We missed our flight.','Perdimos nuestro vuelo.'],
 ['Tu historia','How long have you lived here?','¿Cuánto tiempo llevas viviendo aquí?','How long pide una duración. Here se refiere al lugar actual.','I have lived here [since] May.','Vivo aquí desde mayo.','Since introduce el inicio de un periodo. For introduce su duración.','I have worked here for a year.','Llevo un año trabajando aquí.'],
 ['Una recomendación','Which one lasts longer?','¿Cuál dura más?','Last como verbo significa durar. Longer compara la duración.','This one [lasts] twice as long.','Este dura el doble.','Twice as long duplica la duración. This one es singular, por eso lasts termina en ese.','It costs twice as much.','Cuesta el doble.'],
 ['Negocia el precio','Is the price flexible?','¿Se puede negociar el precio?','Flexible indica que existe margen para cambiar el precio.','I can [offer] a small discount.','Puedo ofrecer un pequeño descuento.','Offer introduce lo que estás dispuesto a dar. Discount es una reducción del precio.','Can you offer free delivery?','¿Puede ofrecer entrega gratuita?'],
 ['Revisión salarial','What have you achieved?','¿Qué has logrado?','Achieved se refiere a resultados concretos que puedes demostrar.','I [increased] sales by ten percent.','Aumenté las ventas un diez por ciento.','By introduce cuánto cambió la cifra. To introduciría el valor final.','Costs fell by five percent.','Los costos bajaron un cinco por ciento.'],
 ['Un cliente molesto','Why is my order late?','¿Por qué se retrasó mi pedido?','Order aquí significa pedido. Late indica que pasó la hora prevista.','Let me [track] your package.','Déjeme rastrear su paquete.','Let me seguido de un verbo sirve para ofrecer una acción inmediata.','Let me find your order.','Déjeme buscar su pedido.'],
 ['Una opinión distinta','What do you think of this plan?','¿Qué opinas de este plan?','Think of pide tu valoración de una propuesta.','I would [prefer] another option.','Preferiría otra opción.','Would prefer suaviza una diferencia de opinión. Another va con un nombre singular.','I would prefer a later time.','Preferiría una hora más tarde.'],
 ['Tu próximo paso','What are you saving for?','¿Para qué estás ahorrando?','La palabra for al final pregunta por la finalidad del ahorro.','I am [saving] for a course.','Estoy ahorrando para un curso.','Am con saving presenta un proceso en marcha. For introduce la meta.','We are saving for a trip.','Estamos ahorrando para un viaje.'],
 ['Confirma tu cita','Does Tuesday work for you?','¿Te viene bien el martes?','Work for you pregunta si el horario te conviene.','Could we [meet] on Wednesday instead?','¿Podríamos reunirnos el miércoles en su lugar?','Instead señala que propones una alternativa a la fecha original.','Could we talk tomorrow instead?','¿Podríamos hablar mañana en su lugar?'],
 ['Prioridades','Which task comes first?','¿Qué tarea va primero?','Comes first pide identificar la prioridad.','Let’s [start] with the invoices.','Empecemos por las facturas.','Let’s incluye a quien habla en la propuesta. With indica por dónde comenzar.','Let’s start with a question.','Empecemos con una pregunta.'],
 ['El siguiente reto','Are you ready to lead the team?','¿Estás listo para dirigir al equipo?','Lead es guiar o estar al frente. Aquí se pronuncia como lid.','I am [ready] for the challenge.','Estoy listo para el reto.','Ready for va delante de una cosa. Ready to va delante de una acción.','I am ready to begin.','Estoy listo para empezar.'],
];

// Una última pista por misión para aplicar lo aprendido a un ejemplo nuevo.
const transfer = [
 'Wrapping paper nombra el material que sirve para envolver. Sell pregunta por su venta.',
 'El nombre de Rosa lleva una ese posesiva. La reserva está a nombre de ella.',
 'Half divide el precio entre dos. La segunda unidad no es gratis.',
 'A diferencia de oat milk, sugar significa azúcar. A little sigue midiendo una cantidad pequeña.',
 'Get off indica bajar del transporte. Stop es la parada donde te bajas.',
 'Noon es el mediodía. Midnight sería la medianoche.',
 'Elevator es el ascensor. By sigue indicando proximidad aunque haya cambiado el punto de encuentro.',
 'Al preguntar, are se mueve delante de you. Friday en singular apunta a un viernes.',
 'Con she, work lleva una ese. Well conserva su forma.',
 'Bank aquí es un banco y park es un parque. From introduce el punto de referencia.',
 'Paid es el participio irregular de pay. Have already paid confirma un pago anterior.',
 'Con el sustantivo the price puedes mantener juntos write y down.',
 'Minutes cambia la unidad. Ten extra minutes son diez minutos adicionales.',
 'By five incluye las cinco como límite. At five indicaría esa hora precisa.',
 'Mat es el tapete de la entrada. Key es lo que tienes que encontrar.',
 'These y are aparecen en plural porque hablas de los dos zapatos.',
 'Let me ofrece hacer la consulta personalmente. My doctor es la persona a quien consultarás.',
 'The line se refiere a la comunicación telefónica. Hold the line pide mantenerla abierta.',
 'Email funciona aquí como verbo. Me indica quién recibirá la copia.',
 'Flight es un vuelo. Missed vuelve a indicar que no llegaste a tiempo.',
 'A year mide una duración completa. Por eso ahora aparece for en vez de since.',
 'Cost se refiere al precio. Con dinero usa twice as much, no twice as long.',
 'Free califica la entrega. No quiere decir que el producto sea gratis.',
 'Fell es el pasado de fall. Aquí los costos disminuyeron, no aumentaron.',
 'Find expresa la acción de localizar. Your order es el pedido de la otra persona.',
 'Later indica una hora posterior. Earlier sería una hora más temprana.',
 'We necesita are. Trip es la meta para la que ahorran varias personas.',
 'Tomorrow sustituye al día propuesto. Delante de tomorrow no necesitas on.',
 'A question es el punto de partida que propones al grupo.',
 'Begin expresa una acción. Por eso ready va seguido de to y no de for.',
];

// Pistas de significado y de construcción, una por objetivo de práctica.
const clues=[
 ['wrap','envolver','Para pedir un favor, empieza con «Could you». La cortesía puede ir al final.'],
 ['under','a nombre de','«It» representa la reserva. «Last name» son dos palabras para decir apellido.'],
 ['get','recibir','Primero se compra una unidad. Después de «and» viene lo que recibes.'],
 ['little','poco','La cantidad se dice antes del tipo de leche. «Oat» indica de qué está hecha.'],
 ['next','próximo','Empieza con la instrucción «Take». Coloca el tipo de tren antes de «train».'],
 ['stay','quedarse','Di quién puede quedarse y termina con la hora límite.'],
 ['by','junto a','El pronombre «it» sigue a la orden «Leave». Al final viene la ubicación.'],
 ['free','disponible','Primero di que estás libre. Para los días de la semana usa «on».'],
 ['well','bien','Coloca el adverbio justo después de la acción de trabajar.'],
 ['across','al otro lado','Mantén juntas las palabras «across from». Después nombra el punto de referencia.'],
 ['already','ya','Abre con «I have» y termina con la cosa revisada, «it».'],
 ['write','escribir','La cortesía abre la frase. «For me» al final señala para quién lo anotas.'],
 ['extra','adicionales','Primero pon la acción en pasado. Después vienen la cantidad y las horas.'],
 ['by','a más tardar','«It is due» anuncia el vencimiento. Termina con el día de entrega.'],
 ['under','debajo de','El objeto perdido se representa con «it». El lugar va después del verbo.'],
 ['too','demasiado','Usa «feels» para contar cómo se siente la prenda y termina con el adjetivo.'],
 ['check','consultar','Empieza con «Please» y termina nombrando al profesional.'],
 ['hold','esperar en línea','«Can» se adelanta a «you» para formar una pregunta. La duración va al final.'],
 ['digital','digital','El artículo «a» aparece antes de la característica de la copia.'],
 ['missed','perdí','Después del verbo en pasado, «the last bus» funciona como una unidad.'],
 ['since','desde','Empieza con el sujeto y el auxiliar. «May» es el mes en que empezó todo.'],
 ['lasts','dura','«This one» sustituye al producto. La comparación completa cierra la oración.'],
 ['offer','ofrecer','Después de «can» va el verbo. El tamaño del descuento se dice antes del sustantivo.'],
 ['increased','aumenté','Di primero qué aumentaste y después cuánto aumentó.'],
 ['track','rastrear','Mantén unido «Let me» y coloca «your» justo antes del paquete.'],
 ['prefer','preferir','Coloca «would» antes del verbo principal. La alternativa cierra la frase.'],
 ['saving','ahorrando','La acción en curso necesita «am». Termina diciendo para qué ahorras.'],
 ['meet','reunirnos','Empieza la propuesta con «Could we». El cambio se señala al final con «instead».'],
 ['start','empezar','«Let’s» abre una propuesta grupal. Termina con los documentos que vas a revisar.'],
 ['ready','listo','Di cómo te sientes con «I am». El reto va detrás de «for».']
];

// Contrastes de vocabulario y gramática. La traducción fija el sentido de
// cada hueco incluso cuando otro verbo también formaría una frase posible.
const contrasts=[
 ['weigh','return'],['above','with'],['pay','give'],['few','many'],['last','first'],
 ['leave','arrive'],['behind','above'],['busy','late'],['good','slowly'],['near','inside'],
 ['never','just'],['read','put'],['fewer','long'],['after','on'],['above','beside'],
 ['very','quite'],['pay','stay'],['call','waited'],['printed','paper'],['caught','took'],
 ['for','until'],['last','costs'],['accept','request'],['reduced','measured'],['wrap','open'],
 ['prefers','suggested'],['paying','waiting'],['leave','start'],['finish','pay'],['late','waiting']
];
export const types = ['Oído','Conversación','Pieza clave','Orden','En otro contexto'];
const strip = text => text.replace(/[\[\]]/g,'');
/** Genera cinco retos sin depender de la posición visual de la opción correcta. */
export function exercises(index){
  const [,cue,meaning,tip,pattern,es,why,extra,translation] = scenes[index];
  const reply=strip(pattern), key=pattern.match(/\[(.+?)\]/)[1];
  const words=reply.split(' ');
  const options=(column,answer,format=x=>x)=>{
    const pool=[answer];
    for(let offset=1;offset<scenes.length && pool.length<3;offset++){
      const item=format(scenes[(index+offset)%scenes.length][column]);
      if(!pool.includes(item))pool.push(item);
    }
    return pool;
  };
  return [
    {title:'¿Qué te preguntan?',en:cue,es:meaning,tip,choices:options(2,meaning),listen:true},
    {title:cue,en:reply,es,tip:why,choices:options(4,reply,strip),prompt:cue},
    {title:pattern.replace(/\[.+?\]/,'____'),en:reply,es,tip:'Aquí «'+key+'» significa «'+clues[index][1]+'». '+es,choices:[key,...contrasts[index]]},
    {title:es,en:reply,es,words,tip:clues[index][2]},
    {title:extra,en:extra,es:translation,tip:transfer[index],choices:options(8,translation)}
  ];
}
