/* The words on the page, and which pictures there are. */
const LOOKS=[
 ['model','3D model','Drag to spin her','A real 3D model, live on the phone. You can walk right around her, and each part flies in and bolts on where you can see it.',
  ['You can see her from any side, which is the best way to learn a shape','One file covers every part and every paint job','New parts and paint are cheap to add later'],['All 41 planes would be about 11 MB, and the whole app is 4 MB now. I\'d have each plane download when it\'s earned, not all at once','Old phones will work harder and get warmer']],
 ['photo','Photo',0,'A computer-made photo of the same model, in late sun on a red dirt strip. It\'s the closest to standing beside her.',
  ['The most real, with proper shadows and shine','Feels like a reward when you unlock one'],['One angle only','Every mix of parts and paint needs its own picture, so paint jobs would have to be cut back. All 41 planes would be about 11 MB in one colour','Goes a bit muddy when it\'s small']],
 ['plate','Side view','','Drawn side-on with inked edges, like a page from an aircraft recognition book.',
  ['The clearest shape, and the way pilots learn to tell planes apart','Still easy to read when it\'s small','Quick on any phone, however old'],['You only ever see one side','Every part is another picture, and so is every paint colour. All 41 planes would be about 9 MB in one colour','From the side, the Cessna\'s wingtip tanks look like they\'re on her roof']],
 ['poster','Travel poster','','Flat colour and a big outback sun, like an old airline poster.',
  ['Closest to the colours the game already has','Would look great on the hangar wall','Small files. All 41 would be about 6 MB in one colour'],['Rivets, panels and small parts mostly disappear','You\'d learn the least from this one']],
 ['plan','Blueprint','','A workshop drawing. The plane stays white and whatever you\'ve added is amber, with its name.',
  ['The clearest way to see what each part is and where it goes','Good for teaching the names of things','Small files, about 6 MB for all 41'],['No paint, so the paint you\'ve bought wouldn\'t show','More like a manual than a prize']]];
const SLOT=['e','p','t','c','h'];
/* each part: its name in the app, what you can see, and what's true */
const PLANES={
 c172:{n:'Cessna 172',of:'a Cessna 172S',p:{
  e:['Bigger engine','Deeper nose, twin exhausts','The shape is made up for the game.'],
  p:['New propeller','Three blades and a chrome spinner','Real. You can buy a three-blade propeller for a 172S.'],
  t:['Long-range tanks','Tanks on the wingtips','Partly real. 172s have been fitted with extra tanks out in the wings. This shape is made up.'],
  c:['Turbocharger','A scoop on top of the nose','The shape is made up for the game.'],
  h:['Stronger floor','A cargo pod under the belly','Real. You can buy a pod for a 172, so \u201cCargo pod\u201d would be a better name.']}},
 spitfire:{n:'Spitfire',of:'a Spitfire Mk IX',p:{
  e:['Bigger engine','Two long bulges on the nose','Real. Later Spitfires got the bigger Griffon engine, and it needed those bulges to fit.'],
  p:['New propeller','Five blades','Real. The Mk XIV had five.'],
  t:['Long-range tanks','A slipper tank under the belly','Real. They came in 30, 45 and 90 gallon sizes.'],
  c:['Intercooler','Deeper coolers under the wings','The shape is made up for the game.'],
  h:['Stronger floor','A beer keg under each wing','Real. Mk IXs flew beer to the troops in Normandy in 1944. \u201cBeer kegs\u201d would be a better name.']}},
 b737:{n:'Boeing 737',of:'a Boeing 737-800',p:{
  e:['Bigger fans','Fatter engines with a saw-tooth edge','Real on the newer 737 MAX. The teeth help keep the noise down.'],
  p:['Winglets','Tall, curved wingtips','Real. Most 737s of this kind can have them.'],
  t:['Extra tanks','You see them through her skin','Real. The business jet version can carry up to nine in the hold.'],
  c:['Lighter wing','Bare carbon fibre','Made up for a 737. The bigger 787 really has a carbon wing.'],
  h:['Big cargo door','Door up, freight going in','Real. Old 737-800s get this door when they\'re turned into freighters.']}}};
/* which mixes were drawn whole. Anything else goes over the top as a see-through patch */
const WHOLE={c172:'epc',spitfire:'ep',b737:'epc'};
/* where each name sits on the blueprint, across and down, in hundredths */
const LAB={c172:{e:[20,88],p:[11,64],c:[33,22],t:[86,80],h:[52,88]},spitfire:{e:[36,24],p:[13,84],t:[35,94],c:[57,89],h:[79,83]},b737:{e:[47,84],p:[89,87],t:[27,94],c:[70,77],h:[14,40]}};
const PAINTS=[['','Factory blue'],['classic','Outback'],['reef','Reef']];
const COV=[['28','found','Airliners like the A320, A350, A380, 747 and 787. Classics like the DC-3, Catalina, Mustang and Concorde. Bush planes like the Beaver, Cub, Islander and Twin Otter. Plus the Hercules, Blackbird, T-38 and Super Guppy.'],
 ['1','close cousin','The Cessna 185. I found a 180, which is nearly the same shape and would need small changes.'],
 ['9','to be made','The Airtourer, Airvan, Bonanza, Baron, HondaJet, CJ4, Learjet, G650 and An-124. I haven\'t found free ones yet, so I\'d build them in Blender from drawings.']];
