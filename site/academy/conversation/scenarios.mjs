// KELO-owned declarative learning content. Scores measure these explicit task goals,
// not language proficiency. Price and appointment details belong to fictional scenarios.
export const scenarios = [
  {
    id: 'mechanic', title: 'Llamar al mecánico', character: "Mike's Auto Repair", level: 'A2',
    introduction: ["Good morning! Mike's Auto Repair. How can I help you?", "Hi there. What can we do for your car today?"],
    tasks: [
      { id: 'problem', label: 'Explicar el problema', prompt: ['What is wrong with your car?'], hint: "My car won't start.",
        patterns: [
          {value:'start', expressions:["(?:car|engine|vehicle).*(?:won't|will not|doesn't|does not|cannot|can't|not) (?:start|crank)", "(?:cannot|can't) start (?:my |the )?(?:car|engine)", "not starting"]},
          {value:'brakes', expressions:["brakes?.*(?:noise|squeak|grind|problem|not working)", "problem.*brakes?"]},
          {value:'oil', expressions:["oil change", "change (?:the |my )?oil"]}
        ], replies: {start:["Do you hear a clicking sound when you turn the key?"],brakes:["Does it happen when you press the brake pedal?"],oil:["Is this a regular oil change?"]} },
      { id:'symptom', label:'Responder al mecánico', prompt:['Could you tell me a little more?'], hint:'Yes, I do.',
        patterns:[{value:'yes',expressions:["^(?:yes|yeah|yep|sure|every time)\\b", "^(?:i hear|there is) (?:a )?click"]},{value:'no',expressions:["^(?:no|nope|not really|nothing)\\b", "^(?:i do not|i don't) hear"]},{value:'sometimes',expressions:["sometimes","only in the morning"]}],
        replies:{yes:['Thanks for explaining.'],no:['Okay, thanks for letting me know.'],sometimes:['I see. That is helpful.']}, after:['Would you like to ask about the price?'] },
      { id:'price',label:'Preguntar el precio',prompt:['What would you like to know about the service?'],hint:'How much does it cost?',
        patterns:[{value:'asked',expressions:["how much","(?:what|how).*(?:cost|price)","(?:cost|price|estimate)"]}],
        replies:{asked:['The inspection is fifty dollars.']},after:['Would you like to book an appointment?'] },
      { id:'day',label:'Solicitar una cita',prompt:['What day works best for you?'],hint:'Can I come tomorrow?',
        patterns:[{value:'tomorrow',expressions:["tomorrow"]},{value:'monday',expressions:["monday"]},{value:'today',expressions:["today"]},{value:'request',expressions:["appointment","schedule","book"]}],
        incomplete:['Great. What day works for you?'],
        replies:{tomorrow:["We can see you tomorrow at ten. Does that work?"],monday:["We have Monday at ten. Does that work?"],today:["We have an opening today at three. Does that work?"]} },
      { id:'confirm',label:'Confirmar la cita',prompt:['Does that time work for you?'],hint:"Yes, that's fine.",
        patterns:[{value:'yes',expressions:["^(?:yes|yeah|sure|okay|ok|perfect|sounds good|that works|that's fine)\\b"]},{value:'no',expressions:["^(?:no|not|can we|could we)\\b"]}],
        incomplete:['No problem. Let us choose another day.'], replies:{yes:["Great! Your practice appointment is confirmed. Have a nice day!"]} }
    ]
  },
  {
    id:'restaurant',title:'Pedir comida',character:'Corner Café',level:'A1',
    introduction:['Hello! Welcome to Corner Cafe. What would you like to order?'],
    tasks:[
      {id:'food',label:'Pedir un plato',prompt:['What would you like to eat?'],hint:"I'd like a sandwich.",patterns:[{value:'sandwich',expressions:['sandwich']},{value:'salad',expressions:['salad']},{value:'soup',expressions:['soup']}],replies:{sandwich:['One sandwich.'],salad:['One salad.'],soup:['One soup.']},after:['Would you like something to drink?']},
      {id:'drink',label:'Elegir bebida',prompt:['What would you like to drink?'],hint:'Water, please.',patterns:[{value:'water',expressions:['water']},{value:'coffee',expressions:['coffee']},{value:'none',expressions:['^no','nothing','no drink']}],replies:{water:['Water, certainly.'],coffee:['One coffee.'],none:['Of course.']},after:['Is that for here or to go?']},
      {id:'location',label:'Indicar dónde comer',prompt:['For here or to go?'],hint:'To go, please.',patterns:[{value:'here',expressions:['for here','eat here']},{value:'takeout',expressions:['to go','takeout','take away']}],replies:{here:['Enjoy your meal!'],takeout:['Your takeout order is ready. Thank you!']}}
    ]
  },
  {
    id:'interview',title:'Entrevista de trabajo',character:'Jordan · Hiring manager',level:'A2',
    introduction:['Hi! Thank you for coming. What kind of work experience do you have?'],
    tasks:[
      {id:'experience',label:'Describir experiencia',prompt:['Tell me about your work experience.'],hint:'I worked in a restaurant.',patterns:[{value:'none',expressions:["no experience","first job","never worked"]},{value:'work',expressions:["\\b(?:work|worked|experience|job)\\b"]}],replies:{none:['That is okay. We provide training.'],work:['Thank you for sharing that.']},after:['When can you start?']},
      {id:'availability',label:'Indicar disponibilidad',prompt:['When are you available to start?'],hint:'I can start next week.',patterns:[{value:'soon',expressions:['tomorrow','next week','monday','immediately','today']},{value:'flexible',expressions:['anytime','any day','flexible']}],replies:{soon:['Thanks.'],flexible:['Great, flexibility is helpful.']},after:['Do you have any questions about the position?']},
      {id:'question',label:'Preguntar por el puesto',prompt:['What would you like to know about the job?'],hint:'What are the working hours?',patterns:[{value:'hours',expressions:['hours','schedule','shift']},{value:'pay',expressions:['pay','salary','how much','wage']},{value:'training',expressions:['training','train']}],replies:{hours:['The practice shift is nine to five. Thanks for coming!'],pay:['The fictional starting pay is twenty dollars per hour. Thanks for coming!'],training:['Training is provided. Thanks for coming!']}}
    ]
  }
];
export const common = {
  unknown: ['Sorry, could you say that another way?', 'I did not quite understand. Could you explain?'],
  repeat: ['Of course.'],
  bye: ['Thank you for calling. Goodbye!'],
  error: ['Let us try again.'],
};
