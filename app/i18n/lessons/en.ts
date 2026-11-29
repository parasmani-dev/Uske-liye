import type { LessonContentDictionary } from "../types";

export const lessons: LessonContentDictionary = {
  heart: {
    process: "Follow a drop of blood returning from the body. It enters the right atrium, moves through the tricuspid valve into the right ventricle, and is pumped to the lungs. There it releases carbon dioxide and picks up oxygen. It returns through the pulmonary veins to the left atrium, passes through the mitral valve, and enters the left ventricle. The next contraction sends it through the aorta to the body. Valves open and close as pressure changes, limiting backflow.",
    structures: {
      aorta: "The aorta is the main artery leaving the left ventricle. It rises from the heart, arches over it, and continues downward. Its branches supply oxygen-rich blood to the body.",
      "left-atrium": "This upper chamber receives oxygen-rich blood from the pulmonary veins. It passes that blood through the mitral valve into the left ventricle.",
      "right-atrium": "This upper chamber receives oxygen-poor blood returning from the body through the two venae cavae. Blood flows from here through the tricuspid valve into the right ventricle.",
      "left-ventricle": "This lower chamber pushes blood through the aortic valve. Its muscular wall is thicker than the right ventricle’s because the body’s circulation requires higher pressure.",
      "right-ventricle": "This lower chamber pumps blood through the pulmonary valve and into the pulmonary trunk. The trunk divides into arteries that carry blood to the two lungs.",
      apex: "The apex is the pointed lower tip, formed mostly by the left ventricle. It angles down and toward the body’s left, helping you orient the model.",
    },
  },
  brain: {
    process: "Think about reaching for a cup. Visual areas in the occipital lobe help locate it. The parietal lobe combines that information with signals about where your arm is, and frontal areas plan the reach. Motor commands travel through the brainstem and spinal cord toward the muscles. The cerebellum uses information about the intended movement and the movement actually happening to help correct the reach as your hand approaches the cup.",
    structures: {
      frontal: "The frontal lobe sits behind the forehead. Its front regions help with planning, decisions, and self-control. The primary motor cortex, just in front of the central sulcus, sends signals that help produce voluntary movements.",
      parietal: "The parietal lobe lies behind the frontal lobe. The primary somatosensory cortex near its front receives information about touch and body position. Other areas combine those signals with information from the eyes to help you judge where things are relative to you.",
      temporal: "The temporal lobe lies along the side of the brain near the ear. Its upper region contains areas that process sound. The hippocampus, deep in the inner temporal lobe, helps form new memories of events and facts.",
      cerebellum: "The cerebellum lies below the back of the cerebrum, behind the brainstem. It helps coordinate the timing and accuracy of movements, maintain balance, and improve movements with practice.",
    },
  },
  lungs: {
    process: "When you breathe in, the diaphragm contracts and moves down, enlarging the chest so air flows in. Air passes through the trachea, bronchi, and smaller bronchioles to tiny sacs called alveoli. Oxygen crosses from the alveoli into nearby capillaries, and carbon dioxide moves in the opposite direction. During a quiet breath out, the diaphragm relaxes and the lungs recoil, pushing air back out.",
    structures: {
      trachea: "The trachea carries air from the larynx toward the chest. Rings of cartilage keep the passage open, while tiny hairs called cilia move trapped particles upward in mucus. At its lower end it splits into two main bronchi.",
      "right-lung": "Two fissures divide the right lung into upper, middle, and lower lobes. Each lobe receives air through a separate branch of the right main bronchus.",
      "left-lung": "The left lung has upper and lower lobes. Its front edge has an indentation called the cardiac notch, which provides room for the heart.",
      bronchus: "Each main bronchus carries air into one lung and branches into narrower airways. The smallest branches lead to the alveoli, where gases pass between air and blood.",
      base: "The broad, curved base of each lung fits over the diaphragm. As the diaphragm moves downward during inhalation, the space available for the lungs increases.",
    },
  },
  liver: {
    process: "Blood from the intestines brings recently absorbed nutrients to the liver through the hepatic portal vein. The hepatic artery also supplies oxygen-rich blood. Liver cells can store some glucose as glycogen after a meal and help return glucose to the blood between meals. They also make bile, which travels through ducts to the small intestine and helps break fat into small droplets that are easier to digest.",
    structures: {
      "right-lobe": "The larger right lobe lies under the diaphragm and extends behind the right lower ribs. On the front surface, the falciform ligament marks the visible division between the right and left lobes.",
      "left-lobe": "The thinner left lobe extends across the midline of the upper abdomen toward the stomach. It sits under the diaphragm, like the right lobe.",
      "inferior-border": "This relatively sharp edge is where the front of the liver meets its underside. It is useful for orienting the liver on the model. The underside faces abdominal organs such as the stomach and right kidney.",
    },
  },
  kidneys: {
    process: "Inside each kidney, a nephron begins with a tiny bundle of capillaries called a glomerulus. Water and small dissolved substances pass into a tubule, while most proteins and blood cells stay in the blood. As fluid travels along the tubule, useful substances and much of the water return to the blood. Some other substances are moved from the blood into the tubule. The fluid that remains becomes urine and drains into the renal pelvis and then the ureter.",
    structures: {
      surface: "A thin, tough layer called the fibrous capsule covers the kidney. Just beneath it is the cortex, where the filtering capillaries of the nephrons are located.",
      hilum: "The hilum is the recessed opening on the inner edge of the kidney. The renal artery brings blood in, the renal vein carries it out, and urine leaves the renal pelvis to enter the ureter here.",
      ureter: "The ureter is a muscular tube running from the kidney to the bladder. Waves of contraction in its wall push urine downward in small bursts.",
    },
  },
  eyeball: {
    process: "Light bends as it passes through the cornea and enters through the pupil. The lens changes shape to help focus objects at different distances on the retina. Rods are especially useful in dim light, while cones provide color vision and fine detail in brighter light. Retinal circuits begin processing the image, and the optic nerve carries the resulting signals toward brain areas involved in vision.",
    structures: {
      cornea: "The cornea is the transparent curved surface at the front of the eye. It protects the front of the eye and provides most of the bending needed to bring light into focus.",
      iris: "The iris is the colored ring around the pupil. Its muscles narrow the pupil in bright light and widen it in dim light, changing how much light enters the eye.",
      optic: "The optic nerve is formed by fibers from retinal ganglion cells. It leaves the back of the eye at the optic disc, where there are no light-sensing cells, creating a small blind spot.",
    },
  },
  intestine: {
    process: "Partially digested food enters the duodenum, the first part of the small intestine, where it mixes with bile and pancreatic juices. Waves of muscle contraction move the contents forward. As digestion continues, most nutrients are absorbed through the small intestinal lining. Material that remains enters the large intestine, where more water is recovered and gut bacteria ferment some of the fiber.",
    structures: {
      "small-intestine": "The small intestine has three parts called the duodenum, jejunum, and ileum. Tiny projections called villi give its lining more surface area to absorb nutrients into blood vessels or, for many fats, into lymph vessels.",
      appendix: "The appendix is a narrow, closed-ended pouch attached to the cecum, near where the small intestine meets the large intestine. Its wall contains immune tissue.",
      colon: "The colon is the main portion of the large intestine and frames much of the small intestine. It recovers water and salts from the contents and moves the forming stool toward the rectum.",
    },
  },
  pancreas: {
    process: "The pancreas sends digestive enzymes and bicarbonate through ducts into the duodenum. Bicarbonate helps neutralize acid arriving from the stomach, while enzymes help digest fats, proteins, and carbohydrates. In a separate process, pancreatic islets release hormones into the blood. Insulin helps lower blood glucose after a meal, while glucagon helps raise it when it falls.",
    structures: {
      head: "The head is the widest part and fits inside the curve of the duodenum. The main pancreatic duct travels through it before delivering pancreatic juice into the duodenum.",
      body: "The body is the elongated middle section behind the stomach. Smaller ducts collect digestive secretions and feed into the main duct, which runs along the gland.",
      tail: "The tail tapers toward the spleen at the body’s left side. It is the end of the gland farthest from the duodenum.",
      "superior-border": "This is the upper edge of the pancreatic body. The splenic artery follows this region on its way toward the spleen, making the border a useful landmark when studying nearby vessels.",
    },
  },
  skin: {
    process: "The outer epidermis limits water loss and helps keep irritants and microbes out. Sensory endings in the skin send information about touch, temperature, and other stimuli to the nervous system. When the body warms up, blood vessels near the surface widen and sweat glands release sweat. As the sweat evaporates, it carries heat away.",
    structures: {
      epidermis: "The epidermis is the outer layer. Cells formed at its base move outward and eventually form a tough surface rich in keratin. That surface is continually renewed as older cells shed.",
      dermis: "The dermis lies beneath the epidermis. Collagen provides strength and elastic fibers let it stretch and recoil. It also contains blood vessels, nerve endings, glands, and many hair follicles.",
      hypodermis: "The hypodermis is the layer below the skin proper. Its fat and connective tissue cushion the body, reduce heat loss, and help attach the skin to deeper structures.",
      follicle: "A hair follicle is a tube that extends down from the skin surface. New cells at its base form the growing hair. A small attached muscle can pull the hair upright, producing a goose bump.",
    },
  },
};
