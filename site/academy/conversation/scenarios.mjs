// Local authored scenario knowledge: concepts, evidence, exclusions, and reviewed replies.
// Dialogue is fictional and educational; no real diagnosis, appointment or transaction.
const rule=(value,expressions,priority=1,excluded=[])=>({value,expressions,priority,excluded});
const denied=term=>["\\b(?:no|not|don't need|do not need|don't have|do not have|without) (?:a |an |the |my |any )?(?:"+term+")\\b","\\b(?:"+term+") (?:is |are |was |were )?(?:fine|okay|ok|good|normal|working well)\\b"];
const dayNames=['today','tomorrow','monday','tuesday','wednesday','thursday','friday','saturday','sunday','next week'];
const shortDays={monday:'mon',tuesday:'tue(?:s)?',wednesday:'wed',thursday:'thu(?:rs)?',friday:'fri',saturday:'sat',sunday:'sun'};
const dayRules=dayNames.map(day=>rule(day,["\\b"+day+"\\b",...(shortDays[day]?["\\b"+shortDays[day]+"\\b"]:[])],2,[...denied(day),...(shortDays[day]?denied(shortDays[day]):[])]));
const dayReplies={
  today:['We have an opening today at three. Does that work?'],
  tomorrow:['We can see you tomorrow at ten. Does that work?'],
  monday:['We have Monday at ten. Does that work?'],
  tuesday:['We have Tuesday at ten. Does that work?'],
  wednesday:['We have Wednesday at ten. Does that work?'],
  thursday:['We have Thursday at ten. Does that work?'],
  friday:['We have Friday at ten. Does that work?'],
  saturday:['We have Saturday at ten. Does that work?'],
  sunday:['We have Sunday at ten. Does that work?'],
  'next week':['We have an opening next week. Does that work?']
};
export const scenarios = [
  {
    id:'mechanic',title:'Llamar al mecánico',character:"Mike's Auto Repair",level:'A2',
    introduction:["Good morning! Mike's Auto Repair. How can I help you?","Hi there. What can we do for your car today?"],
    tasks:[
      {id:'problem',label:'Explicar el problema',prompt:['What is wrong with your car?'],hint:"I have a flat tire. / My car won't start.",
        patterns:[
          rule('start',["\\b(?:refuses to start|fails to start|nothing happens when i turn the key|(?:motor|engine) turns but never starts)\\b","\\b(?:car|engine|vehicle).*(?:won't|will not|doesn't|does not|cannot|can't|not|no) (?:start|crank)\\b","\\b(?:cannot|can't|couldn't) (?:start (?:my |the )?(?:car|engine)|get (?:my |the )?(?:car|engine) (?:to )?(?:start|crank))","\\b(?:not starting|no start|won't start|doesn't start|won't turn over|not turning over|engine won't turn over)\\b"],3),
          rule('tire',["\\b(?:tires? (?:has |have )?gone flat|tires? (?:is |are )?losing air|busted tires?|tires? that needs? replacing)\\b","\\b(?:flat tires?|tires? (?:is |are )?(?:flat|punctured|deflated|leaking|low)|punctured tires?|tire puncture|puncture|tire blew out|blowout|nail (?:is )?in (?:my |the )?tire|ran over a nail|hit a nail|tire pressure|wheel is flat|need (?:a |new |to replace (?:my |the )?)?tires?)\\b","^(?:my |the )?tires?$","\\b(?:or (?:my |the )?tires?|tires? or)\\b","\\b(?:problem|issue|trouble|fix|repair|replace|check).*(?:tires?)\\b"],3,[...denied('flat tires?|tires?|puncture'),"\\btires? (?:is |are )?not (?:flat|punctured)\\b"]),
          rule('brakes',["\\b(?:brakes?|brake pedal|braking)\\b","\\b(?:not stopping|can't stop|won't slow down|will not slow down|squeak when i stop)\\b"],3,denied('brakes?|brake problem')),
          rule('oil',["\\b(?:burning oil|oil replaced)\\b","\\b(?:oil change|change (?:the |my )?oil|need oil|low oil)\\b"],3,denied('oil change')),
          rule('battery',["\\b(?:dead battery|battery|jump start|alternator)\\b"],3,denied('battery|dead battery')),
          rule('overheat',["\\b(?:running hot|steam (?:is )?coming from under the hood)\\b","\\b(?:overheat(?:ing|ed)?|temperature (?:is )?(?:high|hot)|coolant|radiator|engine (?:is )?too hot|car (?:is )?too hot)\\b"],3,denied('overheat(?:ing)?')),
          rule('warning',["\\b(?:check engine|warning light|dashboard light|engine light|light on (?:the |my )?dash)\\b"],3,denied('check engine|warning light')),
          rule('leak',["\\b(?:leak(?:ing|s)?|puddle|losing fluid|dripping)\\b"],3,denied('leak(?:ing|s)?')),
          rule('noise',["\\b(?:screeching sound|clunking sound|judder(?:s|ing)?)\\b","\\b(?:noise|noisy|rattl(?:e|ing)|knocking|vibrat(?:ion|ing|es)|shak(?:e|ing|es)|grind(?:ing)?)\\b"],2,denied('noise|vibration')),
          rule('steering',["\\b(?:steering|wheel (?:is )?hard to turn|pulling to (?:the )?(?:left|right)|alignment)\\b"],3,denied('steering')),
          rule('transmission',["\\b(?:transmission|gearbox|shifting|gear(?:s)? (?:won't|not|doesn't) (?:shift|work)|stuck in gear)\\b"],3,denied('transmission')),
          rule('damage',["\\b(?:accident|crash(?:ed)?|dented|broken windshield|windshield (?:is )?broken|damaged|body damage|hit my car)\\b"],3,denied('accident|damage')),
          rule('maintenance',["\\b(?:maintenance|tune up|service my car|vehicle inspection|need a checkup|car service)\\b"],2),
          rule('general',["\\b(?:car|vehicle|truck|engine).*(?:smells? like (?:gasoline|gas|petrol)|stall(?:s|ing)|lost power|misfir(?:es|ing))\\b","\\b(?:car|vehicle|truck|engine).*(?:not working|not running|isn't working|doesn't work|won't work|does not work|broken|broke down|stopped|problem|issue|something wrong|not right|acting up|not good)\\b","\\b(?:problem|issue|something (?:is )?wrong).*(?:car|vehicle|truck|engine)\\b","\\b(?:car broke|car bad|car died|something is wrong with it)\\b"],1,["\\b(?:car|vehicle|engine|truck) (?:is |was )?not (?:broken|damaged)\\b","\\bno (?:problem|issue) with (?:my |the )?(?:car|vehicle|engine)\\b"])
        ],
        replies:{
          start:['Do you hear a clicking sound when you turn the key?'],
          tire:['Is the tire completely flat?'],
          brakes:['Does it happen when you press the brake pedal?'],
          oil:['Is this a regular oil change?'],
          battery:['Does the car start at all?'],
          overheat:['Does the temperature rise while you are driving?'],
          warning:['Is the warning light on all the time?'],
          leak:['Can you see fluid under the car?'],
          noise:['When do you hear the noise?'],
          steering:['Does it happen when you turn the steering wheel?'],
          transmission:['Does it happen when you change gears?'],
          damage:['Can you tell me what happened?'],
          maintenance:['Is this for regular maintenance?'],
          general:['Could you tell me a little more?']
        }},
      {id:'symptom',label:'Responder al mecánico',prompt:['Could you tell me a little more?'],hint:'Yes, it is. / It happened yesterday. / I am not sure.',
        patterns:[
          rule('sometimes',["\\b(?:every now and then|not all the time|intermittent)\\b","\\b(?:sometimes|occasionally|only (?:happens? )?(?:in the morning|when|at night)|not always|once in a while)\\b"],4),
          rule('unsure',["\\b(?:cannot tell|not certain)\\b","\\b(?:not sure|don't know|do not know|no idea|can't tell)\\b"],4),
          rule('no',["^probably not\\b","^(?:no|nope|not really|nothing)\\b","\\b(?:i don't|i do not|it doesn't|it does not|it is not|it isn't|there is no|can't hear)\\b"],3),
          rule('yes',["^(?:i think so|i guess so|probably yes)\\b","^(?:yes|yeah|yep|sure|every time|exactly|correct|it is(?:$| (?!(?:completely|totally|halfway|the front|the rear)\\b))|it does|i do)\\b","\\b(?:i hear|there is) (?:a )?click"],3,["\\b(?:i do not|i don't|it is not|it isn't|it does not|it doesn't)\\b"]),
          rule('detail',["\\b(?:deflated|air comes out|front (?:left|right)|rear (?:left|right)|halfway|hours? back|since (?:this|last) weekend)\\b","\\b(?:yesterday|today|last night|ago|morning|when i|while driving|all the time|after|before|completely|flat|slow leak|nail|puncture|smoke|noise|click|shak(?:e|ing|es)|hot|cold|stopped|started|fluid|battery|tire|brake|engine|oil|leak|hard to|every day|not moving)\\b"],1)
        ],
        replies:{yes:['Thanks for explaining.'],no:['Okay, thanks for letting me know.'],sometimes:['I see. That is helpful.'],detail:['Thanks for explaining.'],unsure:['No problem. We can take a look at it.']},after:['Would you like to ask about the price?']},
      {id:'price',label:'Preguntar el precio',prompt:['What would you like to know about the service?'],hint:'How much does it cost?',
        patterns:[rule('asked',["\\b(?:what would the bill be|diagnostic charge|free estimate|ballpark figure)\\b","\\bhow much\\b","\\b(?:what|how).*(?:cost|price|charge|fee|estimate)\\b","^(?:cost|price|estimate|quote|charge|fee)(?: please)?$","\\b(?:tell me|give me|need|want|would like|can i get|could i get).*(?:price|cost|estimate|quote|fee)\\b","\\b(?:is it expensive|can i afford it)\\b"],1,["\\b(?:don't|do not|not) (?:need|want|ask) (?:a |the )?(?:price|quote|estimate)\\b"])],
        replies:{asked:['The inspection is fifty dollars.']},after:['Would you like to book an appointment?']},
      {id:'day',label:'Solicitar una cita',prompt:['What day works best for you?'],hint:'Can I come tomorrow?',
        patterns:[...dayRules,rule('request',["\\b(?:appointment|schedule|book|bring|come in|drop off|availability|see me|fit me in|as soon as possible)\\b"])],
        incomplete:['Great. What day works for you?'],replies:dayReplies},
      {id:'confirm',label:'Confirmar la cita',prompt:['Does that time work for you?'],hint:"Yes, that's fine.",
        patterns:[
          rule('no',["^(?:no|not|can we|could we|sorry)\\b","\\b(?:doesn't work|does not work|can't make it|cannot make it|not available|not convenient|not possible|can't come|can't do|won't be there|another (?:day|time)|too (?:early|late))\\b"],3),
          rule('yes',["^(?:yes|yeah|sure|okay|ok|perfect|sounds good|that works|that's fine|absolutely|great|deal|i can)\\b","\\b(?:works for me|see you then|i'll be there|i will be there|that is fine|sounds perfect|that time is fine)\\b"],2)
        ],incomplete:['No problem. Let us choose another day.'],replies:{yes:['Great! Your practice appointment is confirmed. Have a nice day!']}}
    ]
  },
  {
    id:'restaurant',title:'Pedir comida',character:'Corner Café',level:'A1',
    introduction:['Hello! Welcome to Corner Cafe. What would you like to order?'],
    tasks:[
      {id:'food',label:'Pedir un plato',prompt:['What would you like to eat?'],hint:"I'd like a sandwich.",patterns:[rule('sandwich',["\\bsandwich(?:es)?\\b"],1,denied('sandwich(?:es)?')),rule('salad',["\\bsalads?\\b"],1,denied('salads?')),rule('soup',["\\bsoups?\\b"],1,denied('soups?'))],replies:{sandwich:['One sandwich.'],salad:['One salad.'],soup:['One soup.']},after:['Would you like something to drink?']},
      {id:'drink',label:'Elegir bebida',prompt:['What would you like to drink?'],hint:'Water, please.',patterns:[rule('water',["\\b(?:water|h2o)\\b"],2,denied('water')),rule('coffee',["\\b(?:coffee|espresso|americano)\\b"],2,denied('coffee|espresso|americano')),rule('none',["^(?:no|nothing)\\b","\\b(?:no drink|nothing to drink|just food|don't want (?:a |any )?drink)\\b"])],replies:{water:['Water, certainly.'],coffee:['One coffee.'],none:['Of course.']},after:['Is that for here or to go?']},
      {id:'location',label:'Indicar dónde comer',prompt:['For here or to go?'],hint:'To go, please.',patterns:[rule('here',["\\b(?:for here|eat here|dine in|here please|stay here)\\b"]),rule('takeout',["\\b(?:take it home|take this home)\\b","\\b(?:to go|takeout|take out|take away|takeaway|carry out|to take home|bring it home)\\b"])],replies:{here:['Enjoy your meal!'],takeout:['Your takeout order is ready. Thank you!']}}
    ]
  },
  {
    id:'interview',title:'Entrevista de trabajo',character:'Jordan · Hiring manager',level:'A2',
    introduction:['Hi! Thank you for coming. What kind of work experience do you have?'],
    tasks:[
      {id:'experience',label:'Describir experiencia',prompt:['Tell me about your work experience.'],hint:'I worked in a restaurant.',patterns:[rule('none',["\\b(?:new to the workforce|never held a job)\\b","\\b(?:no experience|first job|never worked|don't have (?:any )?experience|no work experience|haven't worked)\\b"],3),rule('work',["\\b(?:receptionist|nurse|teacher|electrician|plumber|mechanic|accountant|cook|janitor)\\b","\\b(?:work|worked|working|experience|job|employed|manager|cashier|driver|waiter|server|sales|customer service|warehouse|construction|cleaner|restaurant|retail|delivery)\\b"])],replies:{none:['That is okay. We provide training.'],work:['Thank you for sharing that.']},after:['When can you start?']},
      {id:'availability',label:'Indicar disponibilidad',prompt:['When are you available to start?'],hint:'I can start next week.',patterns:[rule('soon',["\\b(?:in a fortnight|in a few days|in a month)\\b","\\b(?:tomorrow|next week|monday|tuesday|wednesday|thursday|friday|saturday|sunday|immediately|today|right away|as soon as possible|in (?:a|one|two) week(?:s)?)\\b"]),rule('flexible',["\\b(?:anytime|any time|any day|flexible|whenever|any weekday)\\b"])],replies:{soon:['Thanks.'],flexible:['Great, flexibility is helpful.']},after:['Do you have any questions about the position?']},
      {id:'question',label:'Preguntar por el puesto',prompt:['What would you like to know about the job?'],hint:'What are the working hours?',patterns:[rule('none',["^(?:no questions|no thank you|nothing to ask)\\b"],3),rule('hours',["\\b(?:hours|schedule|shift|working time|what time)\\b"]),rule('pay',["\\b(?:hourly rate|starting rate)\\b","\\b(?:pay|salary|how much|wage|compensation|earn)\\b"]),rule('training',["\\b(?:training|train|learn|orientation|onboarding)\\b"])],replies:{hours:['The practice shift is nine to five.'],pay:['The fictional starting pay is twenty dollars per hour.'],training:['Training is provided.'],none:['Thanks for coming!']},after:['Thanks for coming!']}
    ]
  }
];
export const common={
  unknown:['Sorry, could you say that another way?','I did not quite understand. Could you explain?'],
  clarify:['Which one do you mean?'],
  greeting:['Hello! How can I help?'],
  gratitude:["You're welcome."],
  booking:['I can check availability. First, let us get a little more information.'],
  repeat:['Of course.'],
  bye:['Thank you for calling. Goodbye!'],
  error:['Let us try again.']
};
