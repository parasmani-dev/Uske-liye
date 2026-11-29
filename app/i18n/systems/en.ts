import type { SystemContentDictionary } from "../types";

export const systems: SystemContentDictionary = {
  heart: {
    position: "Find the heart in the middle of the chest between the lungs. Its broad base faces up and back, and its pointed tip tilts down and left. The front edge of the left lung has a notch that makes space for it.",
    connections: [
      { title: "Lungs", detail: "The pulmonary arteries carry blood from the heart to capillaries around the air sacs. After gas exchange, the pulmonary veins bring oxygen-rich blood back to the heart." },
      { title: "Body tissues", detail: "The aorta distributes blood through branching arteries. Capillaries deliver oxygen and nutrients to tissues. Veins then collect the blood and return it to the right side of the heart through two large vessels called the venae cavae." },
      { title: "Heart muscle", detail: "Coronary arteries branch off just after the aorta leaves the heart and supply the heart muscle itself. Most of the blood from that muscle drains through the coronary sinus into the right atrium." },
    ],
  },
  brain: {
    position: "The skull encloses the brain. Beneath the back of the cerebrum are the cerebellum and brainstem. The lower end of the brainstem continues into the spinal cord through an opening at the base of the skull.",
    connections: [
      { title: "Spinal cord and muscles", detail: "Pathways through the spinal cord carry information about the body toward the brain. Signals traveling in the other direction help direct movement through motor neurons that connect to muscles." },
      { title: "Eyes, ears, and face", detail: "Cranial nerves link the brain to sensory organs and muscles in the head. The optic nerve carries signals from the retina. Other cranial nerves convey sound or control movements of the eyes and face." },
      { title: "Heart and lungs", detail: "Circuits in the brainstem adjust breathing and help regulate heart rate and blood pressure. They respond to signals from the body as its needs change." },
    ],
  },
  lungs: {
    position: "Each lung reaches from just above the first rib down to the diaphragm. The heart lies between the lungs. Each lung has a thin covering called pleura that helps it glide against the chest wall as it moves.",
    connections: [
      { title: "Nose and airways", detail: "Nasal passages warm, moisten, and filter incoming air. The trachea and its branches guide it to the tiny air sacs in the lungs." },
      { title: "Diaphragm and ribs", detail: "The diaphragm descends while muscles between the ribs can lift and spread the rib cage. The chest expands, lowering pressure inside the lungs and drawing air in." },
      { title: "Heart and blood", detail: "The right side of the heart sends blood to the lungs. Oxygen enters the blood across the thin walls of the air sacs and capillaries. Most of that oxygen travels back to the heart attached to hemoglobin in red blood cells." },
    ],
  },
  liver: {
    position: "Look beneath the diaphragm on the right side of the upper abdomen. The liver extends across the midline. The gallbladder, stomach, and right kidney are close to different parts of its underside.",
    connections: [
      { title: "Intestines and portal vein", detail: "The hepatic portal vein brings blood from the intestines to the liver. This lets the liver process nutrients such as glucose and amino acids before the blood returns to the general circulation." },
      { title: "Gallbladder and bile ducts", detail: "The liver makes bile. Some bile flows to the gallbladder for storage and concentration. When needed, it passes through the common bile duct into the duodenum, where it helps prepare fats for digestion." },
      { title: "Return to the heart", detail: "After blood from the portal vein and hepatic artery passes through the liver, it collects in the hepatic veins. They drain into the inferior vena cava, which carries blood straight back toward the heart." },
    ],
  },
  kidneys: {
    position: "One kidney sits on either side of the spine along the back wall of the upper abdomen. Their inward-facing edges are where vessels enter and leave and where urine starts its journey to the bladder.",
    connections: [
      { title: "Aorta and vena cava", detail: "Renal arteries branch from the abdominal aorta and deliver blood to the kidneys. Renal veins return blood to the inferior vena cava, a large vein that leads back to the heart." },
      { title: "Ureters and bladder", detail: "Urine collects in a funnel inside each kidney called the renal pelvis. Waves of muscle contraction push it along the ureter to the bladder, which stores it until urination." },
      { title: "Bone marrow", detail: "When oxygen delivery is low, the kidneys release more of a hormone called erythropoietin. It signals the bone marrow to produce more red blood cells." },
    ],
  },
  eyeball: {
    position: "The eyeball sits in a bony socket called the orbit. Fat cushions it, eyelids protect the front surface, and muscles around the globe turn it. The optic nerve leaves from the back of the socket.",
    connections: [
      { title: "Tear glands and nose", detail: "Tears spread across the eye each time you blink, keeping the surface moist. Small openings near the inner corners of the eyelids drain the tears into a passage that leads to the nose." },
      { title: "Eye muscles and cranial nerves", detail: "Six muscles outside each eye turn it in different directions. Three cranial nerves control these muscles so the eyes can move together to follow objects." },
      { title: "Brain and visual pathways", detail: "Signals from the retina travel along the optic nerves. Some fibers cross at the optic chiasm, routing information from the same half of the visual field in both eyes to the opposite side of the brain." },
    ],
  },
  intestine: {
    position: "The small intestine begins just beyond the stomach. Its coils occupy much of the center of the abdomen. The colon rises on the right, crosses the upper abdomen, and descends on the left before the lower bowel enters the pelvis.",
    connections: [
      { title: "Stomach and duodenum", detail: "The stomach releases small amounts of partially digested food into the duodenum. Bile from the liver and gallbladder and juice from the pancreas join it there." },
      { title: "Blood and lymph vessels", detail: "Sugars and amino acids enter blood vessels in the intestinal wall and travel to the liver through the portal vein. Most long-chain dietary fats enter lymph vessels first and reach the bloodstream later." },
      { title: "Colon and rectum", detail: "Contents pass into the large intestine, where more water and salts are absorbed. Muscle contractions advance the remaining material through the colon. The rectum holds stool before elimination." },
    ],
  },
  pancreas: {
    position: "The pancreas lies mainly behind the stomach. Its wider end sits on the right inside the curve of the duodenum. The gland crosses the upper abdomen toward the spleen on the left.",
    connections: [
      { title: "Duodenum and pancreatic duct", detail: "The main pancreatic duct collects enzymes and bicarbonate from across the gland and carries them to the duodenum. Bicarbonate offsets acid from the stomach, giving digestive enzymes a suitable environment to work in." },
      { title: "Liver and bile duct", detail: "In the usual arrangement, the main pancreatic duct and common bile duct join near the duodenum. Digestive enzymes from the pancreas and bile from the liver both reach the same part of the intestine." },
      { title: "Liver, fat, and muscle", detail: "Pancreatic cells also send hormones into the blood. Insulin helps muscle and fat cells take up glucose. Glucagon signals the liver to release glucose when levels fall." },
    ],
  },
  skin: {
    position: "In the circular inset, start at the skin’s surface. The outer layer is the epidermis. Just beneath it lies the dermis. The fatty layer below the dermis cushions and helps anchor the skin to deeper tissues.",
    connections: [
      { title: "Sensory nerves", detail: "Specialized nerve endings detect touch, pressure, or changes in temperature. They relay this information through the nervous system so the body can recognize and respond to its surroundings." },
      { title: "Circulation and sweat glands", detail: "On a hot day, more blood can flow near the skin surface. Sweat glands move water to that surface, where evaporation helps carry away heat. In the cold, reduced blood flow near the surface helps conserve heat." },
      { title: "Immune system", detail: "The outer skin barrier helps keep microbes from entering. When the barrier is damaged, nearby immune cells detect potential threats and signals attract more immune cells to the area." },
    ],
  },
};
