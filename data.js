/* Oefeningen: id, naam, spier, hulpspieren, soort, stap in kg
   Soorten: stapel (gewichtstapel met pin), schijven (machine met losse schijven), stang, dumbbell, lichaam */
const MUSCLES = ["Chest", "Back", "Shoulders", "Rear delts", "Biceps", "Triceps", "Quads", "Hamstrings", "Glutes", "Calves", "Abs"];

const KINDS = {
  stapel:   { name: "Machine or cable", max: 150, step: 5, first: 20 },
  schijven: { name: "Plate-loaded machine", max: 300, step: 5, first: 20 },
  stang:    { name: "Barbell", max: 200, step: 2.5, first: 20 },
  dumbbell: { name: "Dumbbells", max: 60, step: 2, first: 8 },
  lichaam:  { name: "Bodyweight", max: 60, step: 2.5, first: 0 }
};

const LIB = [
  ["bench", "Bench press", "Chest", ["Triceps", "Shoulders"], "stang"],
  ["incbench", "Incline bench press", "Chest", ["Shoulders", "Triceps"], "stang"],
  ["chestm", "Chest press machine", "Chest", ["Triceps", "Shoulders"], "stapel"],
  ["incm", "Incline chest press machine", "Chest", ["Shoulders", "Triceps"], "stapel"],
  ["smithinc", "Smith machine incline press", "Chest", ["Shoulders", "Triceps"], "stang"],
  ["dbbench", "Dumbbell bench press", "Chest", ["Triceps", "Shoulders"], "dumbbell"],
  ["dbinc", "Incline dumbbell press", "Chest", ["Shoulders", "Triceps"], "dumbbell"],
  ["pecdeck", "Pec deck", "Chest", [], "stapel"],
  ["cablefly", "Cable fly", "Chest", [], "stapel", 2.5],
  ["dips", "Dips", "Chest", ["Triceps"], "lichaam"],
  ["pushup", "Push-up", "Chest", ["Triceps"], "lichaam"],

  ["latpd", "Lat pulldown", "Back", ["Biceps"], "stapel"],
  ["latneu", "Close-grip lat pulldown", "Back", ["Biceps"], "stapel"],
  ["rowm", "Row machine", "Back", ["Biceps", "Rear delts"], "stapel"],
  ["cablerow", "Seated cable row", "Back", ["Biceps", "Rear delts"], "stapel"],
  ["csrow", "Chest-supported row", "Back", ["Biceps", "Rear delts"], "schijven"],
  ["dbrow", "Dumbbell row", "Back", ["Biceps"], "dumbbell"],
  ["pullup", "Pull-up", "Back", ["Biceps"], "lichaam"],
  ["pullover", "Straight-arm pulldown", "Back", [], "stapel", 2.5],
  ["backext", "Back extension", "Back", ["Glutes", "Hamstrings"], "lichaam"],

  ["shpm", "Shoulder press machine", "Shoulders", ["Triceps"], "stapel"],
  ["dbshp", "Dumbbell shoulder press", "Shoulders", ["Triceps"], "dumbbell"],
  ["ohp", "Overhead press", "Shoulders", ["Triceps"], "stang"],
  ["latm", "Lateral raise machine", "Shoulders", [], "stapel"],
  ["latc", "Cable lateral raise", "Shoulders", [], "stapel", 1.25],
  ["latdb", "Dumbbell lateral raise", "Shoulders", [], "dumbbell", 1],
  ["reard", "Reverse fly machine", "Rear delts", [], "stapel"],
  ["facep", "Face pull", "Rear delts", ["Back"], "stapel", 2.5],
  ["shrug", "Dumbbell shrug", "Back", [], "dumbbell"],

  ["curlm", "Biceps curl machine", "Biceps", [], "stapel"],
  ["curlc", "Cable curl", "Biceps", [], "stapel", 2.5],
  ["inccurl", "Incline dumbbell curl", "Biceps", [], "dumbbell"],
  ["hammer", "Hammer curl", "Biceps", [], "dumbbell"],
  ["preach", "Preacher curl", "Biceps", [], "stang"],

  ["pushd", "Triceps pushdown", "Triceps", [], "stapel", 2.5],
  ["ohtri", "Overhead cable triceps extension", "Triceps", [], "stapel", 2.5],
  ["trim", "Triceps machine", "Triceps", [], "stapel"],
  ["skull", "Skull crusher", "Triceps", [], "stang"],

  ["legp", "Leg press", "Quads", ["Glutes"], "schijven", 10],
  ["legpm", "Seated leg press", "Quads", ["Glutes"], "stapel"],
  ["hack", "Hack squat machine", "Quads", ["Glutes"], "schijven"],
  ["legext", "Leg extension", "Quads", [], "stapel"],
  ["bulg", "Bulgarian split squat", "Quads", ["Glutes"], "dumbbell"],
  ["squat", "Squat", "Quads", ["Glutes"], "stang"],
  ["legc", "Seated leg curl", "Hamstrings", [], "stapel"],
  ["legcl", "Lying leg curl", "Hamstrings", [], "stapel"],
  ["rdl", "Romanian deadlift", "Hamstrings", ["Glutes", "Back"], "stang"],
  ["dead", "Deadlift", "Hamstrings", ["Glutes", "Back"], "stang"],
  ["hipm", "Hip thrust machine", "Glutes", ["Hamstrings"], "schijven"],
  ["abd", "Hip abduction", "Glutes", [], "stapel"],
  ["calfs", "Seated calf raise", "Calves", [], "schijven"],
  ["calfp", "Leg press calf raise", "Calves", [], "schijven", 10],
  ["crunm", "Crunch machine", "Abs", [], "stapel"],
  ["crunc", "Cable crunch", "Abs", [], "stapel"],
  ["legr", "Hanging leg raise", "Abs", [], "lichaam"]
].map(([id, name, m, sec, kind, step]) => ({ id, name, m, sec, kind, step: step || KINDS[kind].step }));

/* Uitleg per oefening: houding, beweging, let op */
const HOW = {
  bench: ["Lie with your eyes under the bar, feet flat and shoulder blades pulled back.", "Lower the bar slowly to your chest and press it straight up.", "Set the safety pins or ask someone to spot you."],
  incbench: ["Set the bench to about 30 degrees and pull your shoulder blades back.", "Lower the bar to your upper chest and press it up.", "Keep the bench from getting too steep, or your shoulders take over."],
  chestm: ["Adjust the seat so the handles line up with the middle of your chest.", "Press forward until your arms are almost straight, then return slowly.", "Keep your shoulders down and against the back pad."],
  incm: ["Adjust the seat so the handles start at your upper chest.", "Press up at an angle and return with control.", "Keep your lower back against the pad."],
  smithinc: ["Set the bench to about 30 degrees so the bar lands on your upper chest.", "Unhook the bar, lower it and press it up.", "Set the stoppers just below your lowest point."],
  dbbench: ["Lie on a flat bench with the dumbbells beside your chest.", "Press them up and slightly together, then lower them slowly.", "Keep your elbows angled towards your body, not straight out."],
  dbinc: ["Set the bench to about 30 degrees and hold the dumbbells beside your upper chest.", "Press up, then lower until you feel a light stretch.", "Keep your wrists directly above your elbows."],
  pecdeck: ["Adjust the seat so your hands are at chest height.", "Bring your arms together and hold for a moment.", "Only go back as far as feels comfortable for your shoulders."],
  cablefly: ["Set the cables at shoulder height and take a step forward.", "Bring your hands together in an arc.", "Keep your elbows slightly bent at the same angle."],
  dips: ["Support yourself with straight arms and lean slightly forward.", "Lower until your upper arms are about level, then push up.", "Go less deep if you feel it in your shoulders."],
  pushup: ["Place your hands slightly wider than your shoulders, body in a straight line.", "Lower until just above the floor and push up.", "Brace your abs so your hips don’t sag."],
  latpd: ["Lock your thighs under the pad and grip the bar slightly wider than your shoulders.", "Pull the bar to your upper chest and let it return slowly.", "Pull with your elbows and don’t swing your upper body."],
  latneu: ["Use the close grip with your palms facing each other.", "Pull to your upper chest, then straighten your arms fully.", "Keep your chest up."],
  rowm: ["Place your chest against the pad and hold the handles with straight arms.", "Pull your elbows back and squeeze your shoulder blades together.", "Stay in contact with the pad."],
  cablerow: ["Sit upright with your knees slightly bent.", "Pull the handle to your stomach and let it return slowly.", "Keep your back straight and don’t lean far back."],
  csrow: ["Lie with your chest on the pad and let your arms hang.", "Pull your elbows up and back.", "Keep your chest on the pad so your back does the work."],
  dbrow: ["Support one hand and knee on a bench with a straight back.", "Pull the dumbbell to your hip and lower it slowly.", "Don’t rotate your upper body."],
  pullup: ["Hang with straight arms, hands slightly wider than your shoulders.", "Pull yourself up until your chin is over the bar.", "Lower all the way. Use a band or the assisted machine if you can’t do one yet."],
  pullover: ["Stand in front of a high cable with your elbows slightly bent.", "Push the bar down in an arc to your thighs.", "Keep your elbows fixed and move only at the shoulders."],
  backext: ["Set the pad just below your hips.", "Lower forward with a straight back, then rise until your body is in line.", "Stop when you are straight."],
  shpm: ["Adjust the seat so the handles start at shoulder height.", "Press up until your arms are almost straight, then lower slowly.", "Keep your lower back against the pad."],
  dbshp: ["Sit upright with the dumbbells at shoulder height.", "Press up, then lower to about ear height.", "Brace your abs and don’t arch your back."],
  ohp: ["Stand firmly with the bar on your upper chest.", "Press the bar straight up and bring your head under it.", "Tighten your glutes and abs so your back doesn’t arch."],
  latm: ["Place your arms against the pads, shoulders level with the pivot point.", "Raise your elbows out to the side to shoulder height.", "Lower slowly and don’t shrug."],
  latc: ["Set the cable low and stand side-on to it.", "Raise your arm out to the side to shoulder height.", "Keep your elbow slightly bent and don’t swing."],
  latdb: ["Stand upright with a dumbbell in each hand.", "Raise your arms out to the side to shoulder height, then lower slowly.", "Pick a light weight so you don’t have to swing."],
  reard: ["Sit with your chest against the pad, handles at shoulder height.", "Move your arms back in an arc.", "Keep your shoulders down."],
  facep: ["Set the cable at eye level with a rope attached.", "Pull the rope to your face with your elbows high and wide.", "Use a light weight and hold for a moment."],
  shrug: ["Stand upright with a dumbbell in each hand.", "Lift your shoulders straight up and hold for a moment.", "Don’t roll your shoulders."],
  curlm: ["Rest your upper arms flat on the pad.", "Curl up and lower slowly.", "Straighten almost fully without bouncing."],
  curlc: ["Stand in front of a low cable with your elbows at your sides.", "Curl up and return slowly.", "Keep your elbows in place."],
  inccurl: ["Set the bench at an incline and let your arms hang straight down.", "Curl up without moving your elbows forward.", "Lower all the way before the next rep."],
  hammer: ["Hold the dumbbells with your thumbs pointing up.", "Curl up without turning your wrists.", "Don’t swing your upper body."],
  preach: ["Rest your upper arms on the angled pad.", "Curl up and lower slowly.", "Don’t bounce at the bottom."],
  pushd: ["Stand in front of a high cable with your elbows at your sides.", "Push down until your arms are straight.", "Move only your forearms."],
  ohtri: ["Stand with your back to the cable and hold the rope behind your head.", "Extend your arms forward and up.", "Keep your elbows close to your head."],
  trim: ["Adjust the seat so your elbows line up with the pivot point.", "Straighten your arms and return slowly.", "Keep your shoulders down."],
  skull: ["Lie on a bench with the bar above your head.", "Bend your elbows until the bar is near your forehead, then extend.", "Start light and move with control."],
  legp: ["Place your feet hip-width apart in the middle of the platform.", "Lower until your knees bend to about 90 degrees, then press back.", "Don’t lock your knees, and keep your hips on the seat."],
  legpm: ["Adjust the seat so you start with your knees deeply bent.", "Press the platform away and return slowly.", "Don’t lock your knees."],
  hack: ["Place your shoulders under the pads and your feet slightly forward.", "Lower slowly, then press up through your whole foot.", "Keep your back against the pad."],
  legext: ["Line up the pivot point with your knees and the pad with your ankles.", "Straighten your legs and hold for a moment.", "Lower slowly."],
  bulg: ["Put your back foot on a bench and step far enough forward.", "Lower straight down, then push up through your front foot.", "Keep your front knee pointing the same way as your toes."],
  squat: ["Rest the bar on your upper back with your feet shoulder-width apart.", "Lower as if sitting down, then rise through your whole foot.", "Keep your back straight and set the safety bars."],
  legc: ["Line up the pivot point with your knees and lock your thighs in place.", "Pull your heels back under the seat.", "Return slowly until almost straight."],
  legcl: ["Lie face down with the pad just above your heels.", "Pull your heels towards your glutes.", "Keep your hips on the bench."],
  rdl: ["Stand with the bar against your thighs and your knees slightly bent.", "Push your hips back and lower the bar along your legs.", "Keep your back straight and stop when you feel a stretch in your hamstrings."],
  dead: ["Stand with the bar over the middle of your feet and grip it beside your legs.", "Push the floor away and rise with a straight back.", "Keep the bar close to your body."],
  hipm: ["Place the pad on your hips and your feet shoulder-width apart.", "Push your hips up and squeeze your glutes.", "Don’t arch your lower back at the top."],
  abd: ["Sit with your back against the pad and your knees against the cushions.", "Push your knees outward and return slowly.", "Don’t bounce back."],
  calfs: ["Place the balls of your feet on the edge and the pad on your knees.", "Rise as high as you can on your toes.", "Lower slowly until you feel a stretch."],
  calfp: ["Place only the balls of your feet on the bottom edge of the platform.", "Push with your toes and return slowly.", "Leave the safety stops on and keep your knees slightly bent."],
  crunm: ["Set the pad against your chest or hold the handles.", "Curl your upper body forward using your abs.", "Don’t pull with your arms."],
  crunc: ["Kneel in front of a high cable with the rope beside your head.", "Curl your chest towards your pelvis.", "Keep your hips still."],
  legr: ["Hang from a bar with straight arms.", "Raise your knees or legs and lower slowly.", "Don’t swing. Bent knees make it easier."]
};

/* Voorbeeldschema’s. dag: 0 = zondag ... 6 = zaterdag. item: [oefening, sets, reps van, reps tot, rust in seconden] */
const TEMPLATES = [
  { name: "Full body, 3 days", info: "A good place to start", days: [
    ["Full body A", 1, [["legpm", 3, 8, 12, 120], ["chestm", 3, 8, 12, 120], ["latpd", 3, 8, 12, 120], ["latm", 3, 12, 15, 75], ["crunm", 3, 10, 15, 60]]],
    ["Full body B", 3, [["legc", 3, 10, 15, 90], ["shpm", 3, 8, 12, 120], ["rowm", 3, 8, 12, 120], ["curlm", 3, 10, 15, 75], ["pushd", 3, 10, 15, 75]]],
    ["Full body C", 5, [["legp", 3, 8, 12, 120], ["incm", 3, 8, 12, 120], ["cablerow", 3, 8, 12, 120], ["reard", 3, 12, 15, 75], ["calfs", 3, 10, 15, 60]]]] },
  { name: "Upper and lower, 4 days", info: "Every muscle group twice a week", days: [
    ["Upper A", 1, [["bench", 4, 6, 10, 150], ["latpd", 3, 8, 12, 120], ["shpm", 3, 8, 12, 120], ["rowm", 3, 8, 12, 120], ["pushd", 3, 10, 15, 75], ["curlm", 3, 10, 15, 75]]],
    ["Lower A", 2, [["legp", 4, 8, 12, 150], ["legc", 3, 10, 15, 90], ["legext", 3, 10, 15, 90], ["calfs", 4, 10, 15, 60], ["crunm", 3, 10, 15, 60]]],
    ["Upper B", 4, [["incm", 4, 8, 12, 120], ["cablerow", 4, 8, 12, 120], ["pecdeck", 3, 12, 15, 75], ["latm", 4, 12, 20, 75], ["ohtri", 3, 10, 15, 75], ["hammer", 3, 8, 12, 75]]],
    ["Lower B", 5, [["hack", 3, 8, 12, 150], ["rdl", 3, 8, 12, 150], ["hipm", 3, 8, 12, 120], ["legcl", 3, 10, 15, 90], ["calfp", 4, 10, 15, 60]]]] },
  { name: "Push, pull and legs, 3 days", info: "Pushing, pulling and legs on separate days", days: [
    ["Push", 1, [["bench", 4, 6, 10, 150], ["incm", 3, 8, 12, 120], ["shpm", 3, 8, 12, 120], ["latm", 4, 12, 20, 75], ["pushd", 3, 10, 15, 75]]],
    ["Pull", 3, [["latpd", 4, 8, 12, 120], ["rowm", 3, 8, 12, 120], ["reard", 3, 12, 20, 75], ["curlc", 3, 10, 15, 75], ["hammer", 3, 8, 12, 75]]],
    ["Legs", 5, [["legp", 4, 8, 12, 150], ["legc", 3, 10, 15, 90], ["legext", 3, 10, 15, 90], ["hipm", 3, 8, 12, 120], ["calfs", 4, 10, 15, 60]]]] },
  { name: "Upper body focus, 5 days", info: "Mostly machines, extra chest, shoulders and arms", days: [
    ["Upper", 4, [["bench", 4, 5, 8, 180], ["latpd", 3, 8, 12, 120], ["shpm", 3, 8, 12, 120], ["rowm", 3, 8, 12, 120], ["latm", 4, 12, 20, 75], ["pushd", 3, 10, 15, 75], ["curlm", 3, 10, 15, 75]]],
    ["Lower", 5, [["legp", 3, 8, 12, 150], ["legc", 4, 10, 15, 90], ["legext", 3, 10, 15, 90], ["hipm", 3, 8, 12, 120], ["calfs", 4, 10, 15, 60], ["crunm", 3, 10, 15, 60]]],
    ["Push", 6, [["incm", 4, 8, 12, 120], ["chestm", 3, 8, 12, 120], ["shpm", 3, 8, 12, 120], ["pecdeck", 3, 12, 15, 75], ["latm", 4, 12, 20, 75], ["ohtri", 3, 10, 15, 75]]],
    ["Pull", 0, [["latneu", 4, 8, 12, 120], ["csrow", 3, 8, 12, 120], ["pullover", 3, 10, 15, 75], ["reard", 4, 12, 20, 75], ["curlc", 3, 10, 15, 75], ["hammer", 3, 8, 12, 75]]],
    ["Chest and arms", 1, [["bench", 4, 8, 10, 150], ["latm", 5, 12, 20, 75], ["pecdeck", 3, 12, 15, 75], ["inccurl", 3, 8, 12, 75], ["pushd", 3, 10, 15, 75], ["reard", 3, 12, 20, 75]]]] }
];

const MEAS = [["weight", "Weight", "kg"], ["height", "Height", "cm"], ["fat", "Body fat", "%"], ["shoulders", "Shoulders", "cm"], ["chest", "Chest", "cm"], ["arm", "Upper arm", "cm"], ["waist", "Waist", "cm"], ["hips", "Hips", "cm"], ["thigh", "Thigh", "cm"], ["calf", "Calf", "cm"]]
  .map(([id, name, unit]) => ({ id, name, unit }));
const POSES = ["Front", "Side", "Back"];
