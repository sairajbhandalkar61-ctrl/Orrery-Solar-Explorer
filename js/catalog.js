import {bodies} from './data.js'
import {urls} from './links.js'
import {maps} from './maps.js'
import {vehicles} from './vehicles.js'
export const satellites={
 9:[3,27.3217,384400],
 16:[5,1.76914,421700],17:[5,3.55118,671100],18:[5,7.15455,1070400],19:[5,16.689,1882700],
 20:[6,15.945,1221900],21:[6,1.370218,238000],23:[8,-5.87685,354800],24:[6,2.736915,377700],25:[6,4.5182,527100],26:[15,6.38723,19596]
}
export const groups={3:[9],5:[16,17,18,19],6:[21,24,25,20],8:[23],15:[26]}
export const worldIds=[0,1,2,3,4,5,6,7,8,9,...maps.map((m,i)=>i+15)]
export const craftIds=[10,11,12,...vehicles.map((m,i)=>i+27)]
export const sizes=[1392700,4879,12104,12756,6792,142984,120536,51118,49528,3475,,,,,,2377,3643,3122,5262,4821,5150,504,940,2707,1123,1527,1212]
export const days=[25.05,58.65,-243.02,.99727,1.026,.4135,.444,-.718,.671,27.3217,,,,,,-6.38723,1.76914,3.55118,7.15455,16.689,15.945,1.370218,.378,-5.87685,2.736915,4.5182,6.38723]
const notes=[
 'A heart-shaped region of nitrogen ice marks Pluto’s surface. The smooth left half is a plain where slow-moving ice continually reshapes the landscape.',
 'A gravitational tug-of-war with Jupiter and nearby moons repeatedly flexes Io. The heat released by that flexing powers hundreds of volcanoes.',
 'Long fractures crisscross Europa’s bright ice. Measurements of its magnetic environment point to a salty ocean hidden below the crust.',
 'Ganymede is larger than Mercury. A core of moving metal generates a magnetic field around this moon of Jupiter.',
 'Ancient impacts cover the dark surface of Callisto. Its many surviving craters record billions of years of collisions.',
 'Titan has an atmosphere rich in nitrogen. At its cold surface, liquid methane and ethane collect in lakes and seas beneath a golden haze.',
 'Jets of ice and water vapor escape through cracks near the south pole. Cassini sampled the plumes, revealing clues to a subsurface ocean.',
 'Ceres is the largest body in the main asteroid belt. Bright deposits in Occator Crater contain salts left behind when briny water reached the surface.',
 'Triton orbits in the opposite direction to Neptune’s spin. Its unusual path suggests Neptune captured it. Voyager 2 saw dark plumes on its icy surface.',
 'Dione has a rugged landscape of ancient impact craters and bright ice cliffs created by fractures in its crust.',
 'The icy surface of Rhea, Saturn’s second-largest moon, is covered with craters. Some of the largest impacts left broad circular basins.',
 'Pluto and Charon always turn the same faces toward each other. Both orbit a shared center of mass that lies outside Pluto.'
]
bodies.push(['Black Hole','Gravity and light','','','','','sgr','anatomy'])
for(let [j,m] of maps.entries()){
 let i=j+15,host=satellites[i]?.[0],period=satellites[i]?.[1]
 urls[m.key]=m.url
 bodies.push([m.name,host?'Moon of '+bodies[host][0]:'Dwarf planet',sizes[i].toLocaleString('en-US')+' km',Math.abs(days[i]).toFixed(3)+' days',host?Math.abs(period).toFixed(3)+' days':i===15?'248 years':'4.6 years',notes[j],'',m.key])
}
const records={
 voyager:['Voyager','Interstellar probe','1977','Outer planets','The twin Voyagers used planetary flybys to gain speed and change direction. Find the large white dish that sends faint radio signals back to Earth.'],
 ingenuity:['Ingenuity','Mars helicopter','2021–2024','Mars','Two rotors turned in opposite directions to lift this helicopter in the thin air of Mars. Its first powered flight lasted about 39 seconds.'],
 hubble:['Hubble','Space telescope','1990','Earth orbit','The long cylinder shelters a mirror that collects starlight above the atmosphere. Astronauts visited five times to repair and upgrade Hubble.'],
 webb:['Webb Telescope','Infrared observatory','2021','Sun–Earth L2 region','Eighteen gold-coated segments act together as a single mirror. The wide sunshield keeps the telescope cold enough to detect faint infrared light.'],
 parker:['Parker Solar Probe','Solar probe','2018','Solar corona','A thick carbon shield faces the Sun, protecting instruments behind it. The probe has flown through the solar corona to study the origins of the solar wind.'],
 perseverance:['Perseverance','Mars rover','2020','Jezero Crater','Look for the six wheels and instrument mast. The rover drills rock cores and studies ancient environments that could once have supported microbes.'],
 juno:['Juno','Polar orbiter','2011','Jupiter','Three long solar arrays gather light far from the Sun. On close passes over Jupiter, Juno measures gravity and magnetism to probe beneath the clouds.'],
 apollo:['Lunar Module','Apollo lander','Apollo program','The Moon','The lower stage carried the landing legs and descent engine. The upper cabin lifted off from the Moon to meet the command module in lunar orbit.'],
 crewSuit:['Crew Escape Suit','Launch and entry suit','Shuttle era','Cabin safety','The orange pressure suit protected crew during launch and reentry. A pressure seal helped keep an astronaut alive if the cabin suddenly lost air.'],
 emu:['EVA Spacesuit','Extravehicular Mobility Unit','Spacewalks','Outside a spacecraft','The hard upper torso connects the arms, helmet and lower body. A backpack carries oxygen and cooling equipment. The visor shields the eyes from sunlight.'],
 orion:['Orion','Crew capsule','Artemis program','Lunar space','A heat shield protects the crew module during atmospheric reentry. The service module supplies air, water, power and thrust during the flight.']
}
for(let m of vehicles){
 urls[m.key]=m.url
 const [name,type,year,target,desc]=records[m.key]||[m.name,'Spaceflight model','NASA','Spaceflight',m.credit]
 bodies.push([name,type,name==='Webb Telescope'?'NASA / ESA / CSA':'NASA',year,target,desc,'',m.key])
}
export const flights=[
 ['Solar System','All missions, planets and small bodies','solar-system/#/home'],
 ['Voyager 1','Heliosphere crossing · 2012','solar-system/#sc_voyager_1?time=2012-08-25T23:00:19.202+00:00&rate=0'],
 ['Europa Clipper','Follow the spacecraft','solar-system/#sc_europa_clipper'],
 ['Total solar eclipse','Shadow path and views from Earth','solar-system/#/story/total_solar_eclipse'],
 ['Parker Solar Probe','Close approach · 2024','solar-system/#sc_parker_solar_probe/distance?rate=0&time=2024-12-24T10:57:38.666+00:00&to=sun'],
 ['Mars eclipse','Perseverance landing site · 2022','solar-system/#/sc_mars_2020_landing_site?time=2022-04-02T10:54:27.271+00:00&rate=0'],
 ['OSIRIS-REx','Sample return · 2023','solar-system/#sc_osiris_rex_src?rate=0&time=2023-09-24T10:41:54.806+00:00'],
 ['Asteroid Watch','Close approaches to Earth','asteroids/#/watch/'],
 ['Asteroids and comets','Small bodies in motion','asteroids/#/story/asteroids_101'],
 ['Exoplanets','Beyond the solar system','exo/#/'],
 ['Earth','Our planet from orbit','earth/#/']
]
export const destinations={voyager:1,parker:4,perseverance:5,ISS3D:10}
export {vehicles}

