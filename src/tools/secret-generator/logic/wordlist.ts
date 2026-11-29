/**
 * Passphrase wordlist: 1648 distinct, common, lowercase English words (3–8 letters, a–z only),
 * curated for this project to be easy to read and type. Bundled with the app — no network,
 * no third-party packages. Each word contributes log2(1648) ≈ 10.69 bits of entropy.
 *
 * Invariants (enforced by wordlist.test.ts): unique, sorted, /^[a-z]{3,8}$/, length ≥ 1024.
 * Changing this list changes passphrase entropy — keep it sorted and deduplicated.
 */
const RAW_WORDS = `
abacus abbey able absorb academy accent acid acorn acoustic acre active actor adapt admiral
adobe aerial afford agenda agent agile airport aisle alarm album alert alien alley almond alpaca
alpine amazing amber ample amuse anchor angle ankle anthem antler apex apple apron aqua arcade
arch arctic arena armchair armor aroma arrow artful artist ascend aspen aspire atlas atom attic
audio autumn avenue aviator avocado awake award axis bacon badge badger bagel baker balance
balcony ballad balloon ballot bamboo banana bandana banjo banner banquet barley barn barrel
basil basin basket batch battery bazaar beach beacon beagle beam bean beanie bear beaver bedrock
beet begin bell belt bench beret berry bicycle binder bingo birch biscuit bison bistro blade
blanket blaze blend blender blimp blink blizzard blossom blouse blue bluff blush board boat
bobcat bolt bonfire bongo bonus book boost boot border bottle boulder bounce bouquet bowl boxer
bracket braid branch brass brave bravo bread breeze breezy brick bridge brief bright brisk broom
brownie brush bubble bucket buckle buddy budget buffalo buffet bugle bulb bumper bundle bunker
bunny buoy burger burrito bushel butter button buyer buzz cabbage cabin cable cactus cadet cafe
cake calm camel camera camp camper canal canary candle candy canoe canvas canyon cape captain
caramel caravan carbon cardinal cargo carnival carousel carpet carrot cart cascade cashew castle
cattle cavern cedar celery cello cement census ceramic cereal chair chalk champ chapel charcoal
chariot charm chart cheese chef cherry chess chest chili chimney chip chisel chorus chowder
cider cinder cinema circle citadel citrus civic claim clam clarinet classic clay clever cliff
climb clinic cloak clock closet cloth cloud clover coach coast cobalt cobra cocoa coconut cocoon
coffee cola collar colony column comet comic compass condor confetti consul cookie copper coral
cord cork corn cosmic cosmos cottage cotton couch cougar cover cozy crab craft crane crate
crater crayon cream creek cricket crimson crisp crocus cross crouton crowd crown cruise crumb
crust crystal cube cuckoo cumin cupcake curator curly curve cushion custard cyan cycle cymbal
cypress dahlia dairy dance dancer dapper dash date dawn debut decade decal decimal decoy deer
delight delta denim depot derby desert desk detail dew dial diamond diary dice diesel diner
dingo dinner dipper disco disk ditto diver dock doctor dodge dollar dolphin domain dome domino
donkey donut doodle door dorm dough dove dozen draft dragon drama drawer dream dresser drift
drill drizzle drum dryer duck duet duffel dumpling dune dusk dust duvet dynamo eagle earbud
early earth earthy easel easy echo eclair eclipse ecology edge eel effort egg elbow elder
elegant elk elm ember emblem emerald empire emu enamel encore energy engine enjoy entry envoy
epic equal equator era errand escape espresso essay estate evening event ever exact exit exotic
expert expo fable fabric facet factory fairy falafel falcon famous fancy fantasy farm farmer
fashion fawn feast feather fedora felt fence fender fern ferret ferry festival fetch fiber
fiddle field fiesta fig figure film finale finch firefly fishing fitness flag flame flannel
flash flask fleet flicker flint flipper float flock flora floral flour fluffy flurry flute foam
focus fog foil folder folk fondue forest fork fortune forum fossil fountain fox foyer fragile
frame freckle freeway fresh frisbee frog frost frozen fruit fudge fuel funnel fusion futon fuzzy
gadget gala galaxy gallon gallop garage garden garlic garnet gauge gazebo gecko gem genius
gentle geyser giant gift ginger giraffe glacier glad glass glide glimmer glitter globe gloss
glove glow goat goblin goggles golden golf gondola goose gorilla gourmet gown grace grain grand
granite granola grape graph grass gravel gravity gravy green greet grid griffin grill grizzly
grocery groove grove guard guava guest guild guitar gumbo gumdrop gust gym habit haiku halo
hamlet hammer hammock hamster handle harbor harmony harp harvest hatch hatchet haven hawk hazel
headset heart heater heavy hedge hedgehog height helium helmet herb hermit hero heron hickory
hiker hiking hill hinge hippo hive hobby holiday holly honest honey hood hook hopeful horizon
hornet horse hostel hotdog hotel hound hug hula humble hummus humor hurdle husky hut hybrid
hyena hymn iceberg icicle icing icon idea ideal igloo iguana image impact inch income index
indigo indoor ink inkwell inlet inner input insect intern invent iris iron island ivory ivy
jackal jacket jade jaguar jam jar jasmine jaunt jazz jeans jeep jelly jester jet jetty jewel
jigsaw jingle jockey jog jolly journal journey joy judge juice jumbo jumper jungle junior
juniper jury jute kale kangaroo karate kayak kebab keen kelp kennel kernel ketchup kettle key
khaki kickoff kilo kilt kimono kind kindle kingdom kiosk kitchen kite kitten kiwi knack knee
knight knit knob knot koala kudos label lace ladder lagoon lake lamb lamp landmark lantern lapel
laptop larch large laser lasso latch latte laurel lava lavender lawn layer leader leaf league
lean lecture ledge legacy legend lemon lemur lens lentil leopard letter level lever liberty
library lichen lift lilac lily limber lime linen lion liquid listen lively lizard llama loaf
lobby lobster local locket lodge lofty logic logo lollipop loom loop lotion lotus lounge loyal
lucid lucky luggage lullaby lumber lumen lunar lunch lynx lyric macaw machine macro maestro
magic magnet magpie mail mallet mammoth manatee mandolin mango manor mantle map maple marathon
marble margin marigold marina market marlin marmot marsh mascot mask matrix meadow medal mellow
melody melon memo mentor menu merit mermaid mesa mesh metal meteor metro midday midnight mild
milk mill mimic minnow mint mirror miso mist mitten mixer mobile mocha model modest mohair
monarch monk monsoon moon moose mortar mosaic moss motel motor motto mound mountain mouse mousse
muesli muffin mug mule mural muse museum mushroom music mustard mystic myth nachos napkin narrow
narwhal native nature navy nebula nectar needle neon nest nettle network newt nibble nickel
nifty night nimble ninja nitro noble nomad noodle nook noon normal north notch notebook nova
novel novice number nutmeg nylon oak oar oasis oatmeal oats oboe ocean ocelot octave octopus
office olive omega omelet onion onward opal open opera optic opus oracle orange orbit orca
orchard orchid ore organ origin ostrich otter ounce outdoor outer outfit outlet oval oven owl
oxford oxygen oyster pace paddle pagoda pail paint pajamas palace palette palm pancake panda
panel panther papaya paper paprika parade parcel parka parrot parsley pasta pastel pastry patch
patio patrol pattern pawn peach peacock peak peanut pearl pebble pecan pedal pelican pencil
penguin pennant pepper perch petal pewter phantom phoenix phone photon piano piccolo pickle
picnic pier pigeon piglet pillow pilot pinball pine pinecone pinto pioneer pipe pirate pitcher
pivot pixel pizza plaid planet plank plasma platter player plaza pliers plot plow plum plume
plywood pocket poem poet pogo polar polka pollen poncho pond pony popcorn poppy porch porridge
portal postcard potato potion pottery pouch powder prairie pretzel prism proton prune pudding
pueblo puffin pulley pulse puma pumpkin puppet puppy purple puzzle pylon pyramid quail quaint
quarry quartz quasar queen quench quest quick quiet quill quilt quiver quiz quota rabbit raccoon
racket radar radiant radio radish raft rafter ragtime rain rainbow raisin rake rally ramen ramp
ranch range rapid rapids rascal rattle raven ravioli ready rebel recipe recital recycle redwood
reef refuge regal reindeer relay relic remote replay reptile rescue resort retro reward rhino
rhythm ribbon rice riddle rider ridge rim ring rink rinse ripple ritual rival river road roast
robe robin robot rocket rocky rodeo romp roof rookie rooster root rope rose rosemary rotor round
route rover rowboat royal rubber ruby rudder rugby ruler rumba rumble runway rust rustic sable
saddle safari safe saffron saga sage sail sailor salad salmon salsa salt salute sample sandal
sandbox sapphire sardine sash satchel satin sauce saucer sauna savanna savory scale scallop
scarf scarlet scenic scholar school scone scooter scout sculpt sea seagull season seed sequin
sesame shadow shark shelf shell shelter sherbet shield shiny ship shore shovel shrimp shrub
shuttle sierra siesta signal silk silo silver simple siren skate sketch skillet skunk sky
skyline slalom slate sled slipper slogan slope sloth smile smooth snack snail snapper sneaker
snorkel snow snowman soap soccer socket soda sofa soil solar sonar sonic sonnet sorbet sound
soup south soybean spade spark sparrow spatula spice spider spinach spiral splash sponge spool
spoon sporty spring sprint sprout spruce spud spur square squash squid squirrel stable stack
stadium stair stamp stanza staple star starfish statue steam steel stencil stereo stew stingray
stitch stone stool stork storm story stove strap straw stream street stride string stucco studio
sturdy subway suede sugar summer summit sunbeam sundae sunny sunset supper surf surfer sushi
swamp swan sweater swift swing switch symbol syrup tabby table tablet tackle taco taffy talent
talon tamale tandem tango tank tape tapir target tart tassel tavern teal teapot teddy temple
tempo tennis tent terrace terrier thermos thimble thistle thread thrift thumb thunder thyme
tiara ticket tidal tidy tiger tile timber timer tinsel tiny tissue titan toad toast toffee tofu
token tomato tonic toolbox topaz topic torch tornado tortilla toucan towel tower toy tractor
trail train tram trapeze travel treble tree trellis trench trend tribe trident trio trivia
trolley trophy tropic trout trowel truck truffle trumpet trunk tuba tulip tuna tundra tunnel
turbo turkey turnip turtle tutor tuxedo tweed twig twilight twin twister typhoon ukulele ultra
umbrella uncle unicorn union unique unit unpack upbeat uphill uplift upper upright urban useful
usher utopia vacuum valley valve van vanilla vapor vase vault veggie velvet vendor venue verse
vertex vessel vest vibe video viking village vine vinyl violet violin virtue visa visor vista
vital vitamin vivid vocal voice volcano vortex vowel voyage vulture wafer waffle wagon wallet
walnut walrus wand wander warden wardrobe warm wasabi wasp watch water wave wax wedge weekend
whale wheat wheel whisk whistle wick widget willow wind windmill window wing winter wisdom wish
wizard wolf wombat wonder wood woodland wool workshop world wreath wren yacht yak yard yarn
yellow yeti yodel yogurt yolk young zany zebra zen zeppelin zero zest zigzag zinc zinnia zipper
zodiac zone zoom zucchini
`;

export const WORDLIST: readonly string[] = Object.freeze(RAW_WORDS.trim().split(/\s+/));
