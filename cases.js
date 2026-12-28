"use strict";

(() => {
  // Clinical observations are separate from the fictional host-signal challenges.
  // Source groupings and limits are documented in sources/field-atlas.md.
  const sites = {}, cases = {};
  function site(id, name, tissue, palette, foci, repair, landscape) {
    sites[id] = { id, name, tissue, palette, foci, repair, landscape };
  }
  site("brain", "Brain + PVS", "Brain parenchyma", ["18243f", "81aaff", "ffb48c"],
    ["Neural stress", "Axon debris", "Glial alarm"], "Glial repair site",
    "Patrol the sleeve around a brain venule. At the glia limitans, switch to a microglial cell among neurons and myelinated axons.");
  site("lung", "Lung", "Alveolar tissue", ["352236", "f28c88", "8ad9eb"],
    ["Alveolar injury", "Septal stress", "Air sac debris"], "Alveolar repair",
    "Fly between the cupped walls of air sacs and the small vessels wrapped around them.");
  site("airway", "Airway", "Airway epithelium", ["0e3541", "63cabe", "ffd4a6"],
    ["Ciliary stress", "Mucosal alarm", "Surface debris"], "Airway repair",
    "Skim the beating cilia above a strip of respiratory epithelium.");
  site("gut", "Intestine", "Intestinal mucosa", ["3c2028", "ffa470", "ffe3ab"],
    ["Villus injury", "Epithelial alarm", "Mucosal debris"], "Villus repair",
    "Explore the folds between fingerlike villi, where an absorptive surface meets immune tissue.");
  site("liver", "Liver", "Liver parenchyma", ["341d29", "e38c70", "ffc966"],
    ["Hepatocyte stress", "Lobular alarm", "Cell debris"], "Lobular repair",
    "Follow the spaces between plates of hepatocytes and survey the lobular neighborhood.");
  site("heart", "Heart", "Myocardium", ["3c1728", "ff756f", "f7b493"],
    ["Muscle stress", "Interstitial alarm", "Fiber debris"], "Muscle repair",
    "Navigate between striated cardiac muscle fibers as they contract.");
  site("skin", "Skin", "Dermal interface", ["40212e", "ffb791", "ed8eb0"],
    ["Dermal alarm", "Surface stress", "Skin debris"], "Barrier repair",
    "Move beneath layers of flattened skin cells and through the supporting connective tissue.");
  site("joint", "Joint", "Synovium", ["103142", "72d5cf", "e9c499"],
    ["Synovial alarm", "Lining stress", "Joint debris"], "Synovial repair",
    "Trace the folded synovial lining at the edge of a fluid-filled joint.");
  site("stroma", "Stroma", "Barrier stroma", ["0a3037", "53adb1", "df958c"],
    ["Stress focus", "Metabolite focus", "Debris focus"], "Stromal repair site",
    "Practice crossing the vessel and clearing three foci among braided stromal fibers.");

  const patterns = {
    sweep: { name: "Sweep", hint: "Scan before acting to avoid a bystander response." },
    patrol: { kind: "patrol", name: "CD8 patrol", hint: "Approach three host cells. Scan at contact, engage a match and spare nonmatches. Stay in contact until the synapse closes." },
    uptake: { kind: "bacterial", name: "Phagocytosis", hint: "Scan up close to see the iC3b coating. As a phagocyte, choose Engulf and hold contact with each of three particles." },
    wound: { kind: "bacterial", name: "Wound cleanup", hint: "Scan at contact. Engulf two tagged particles and take control of a macrophage to clear a dying neutrophil." },
    verify: { name: "Faint signals", hint: "Keep a scan active to identify and clear each focus." },
    pulse: { name: "Flares", hint: "Bright flares raise the cost of acting. Wait for a dimmer pulse or scan first." },
    echo: { name: "Echo", hint: "One alarm moves after your first action. Follow it to its second location." }
  };
  function entry(id, site, name, agent, glyph, pattern, note, deep = false) {
    const kind = glyph === "fragment" ? "training" : patterns[pattern].kind || "viral";
    cases[id] = { id, site, name, agent, glyph, pattern, note, deep, kind };
  }
  entry("covid", "lung", "COVID-19", "SARS-CoV-2", "crown", "pulse",
    "Severe COVID-19 pneumonia can injure both air sacs and small vessels. This scene represents severe lung involvement, not the usual course of every infection.");
  entry("neurocovid", "brain", "COVID-19", "SARS-CoV-2 associations", "host", "verify",
    "Studies of severe COVID-19 have described inflammation around brain vessels and reactive glia. These findings do not prove infection of neurons. This scene shows host signals only.");
  entry("tumor", "stroma", "Stray tumor cells", "Cancer surveillance / CD8 killer T cell", "tumor", "patrol",
    "Not an infection. Pilot a primed killer T cell among scattered tumor cells and a stressed healthy neighbor. Only the matching peptide on MHC I permits engagement in this model. A cell seen in blood does not imply metastasis.");
  entry("infected", "airway", "Infected-cell patrol", "Model virus / CD8 killer T cell", "infected", "patrol",
    "In this training scene, some airway cells display a matching viral peptide on MHC I. A stress signal alone cannot tell a killer T cell which neighbor to engage. No specific virus or clinical outcome is modeled.");
  entry("bacterial-lung", "lung", "Bacterial lung infection", "Model extracellular bacteria", "cocci", "uptake",
    "Near an air sac, complement fragments coat bacterial particles. An activated macrophage can use CR3 to help take them up. This is one route of recognition, not a CD8 check of a host cell.");
  entry("bacterial-wound", "skin", "Bacterial wound infection", "Model extracellular bacteria", "bacillus", "wound",
    "Neutrophils can engulf bacteria in a wound. Macrophages also remove dying neutrophils. This second kind of cleanup, called efferocytosis, helps resolve inflammation.");

  entry("powassan", "brain", "Powassan", "Powassan virus (POWV)", "halo", "echo",
    "Some infections are silent. A neurological presentation can involve inflammation of the brain, its coverings, or both.", true);
  entry("usutu", "brain", "Usutu", "Usutu virus (USUV)", "halo", "verify",
    "Most human infections appear silent. Rare reports describe encephalitis or inflammation of both brain and meninges.", true);
  entry("westnile", "brain", "West Nile", "West Nile virus (WNV)", "halo", "pulse",
    "Encephalitis is one possible neurological complication. It is not representative of most West Nile infections.");
  entry("tbe", "brain", "Tick-borne encephalitis", "Tick-borne encephalitis virus (TBEV)", "halo", "sweep",
    "Neurological disease can involve the brain, meninges or spinal cord. This view concentrates on brain inflammation.");
  entry("japanese", "brain", "Japanese encephalitis", "Japanese encephalitis virus (JEV)", "halo", "verify",
    "A recognized cause of viral encephalitis in Asia. The mission focuses on protecting neural tissue, not on predicting neurological outcomes.");
  entry("stlouis", "brain", "St. Louis encephalitis", "St. Louis encephalitis virus (SLEV)", "halo", "pulse",
    "The neurological illness can resemble West Nile disease. The appearance of inflammation alone cannot distinguish them.", true);
  entry("murray", "brain", "Murray Valley", "Murray Valley encephalitis virus (MVEV)", "halo", "echo",
    "In Australia, most infections produce no symptoms. The rare encephalitic form can leave lasting neurological difficulties.", true);
  entry("kunjin", "brain", "Kunjin", "West Nile virus, Kunjin subtype", "halo", "verify",
    "This Australian West Nile subtype has rarely been associated with encephalitis. It is included as a regional case, not a separate species count.", true);
  entry("lacrosse", "brain", "La Crosse", "La Crosse virus (LACV)", "buds", "sweep",
    "The neurological form disproportionately affects children. Seizures can accompany the encephalitis.", true);
  entry("jamestown", "brain", "Jamestown Canyon", "Jamestown Canyon virus (JCV)", "buds", "verify",
    "A febrile illness can sometimes involve the meninges or brain. Reported neurological cases include adults as well as children.", true);
  entry("snowshoe", "brain", "Snowshoe hare", "Snowshoe hare virus (SSHV)", "buds", "echo",
    "A small number of reports, including one from Manitoba, describe meningoencephalitis. They do not establish how often it occurs.", true);
  entry("cache", "brain", "Cache Valley", "Cache Valley virus (CVV)", "buds", "pulse",
    "Rarely recognized in people, with reports ranging from fever to severe brain inflammation. The clinical spectrum remains uncertain.", true);
  entry("oropouche", "brain", "Oropouche", "Oropouche virus (OROV)", "buds", "echo",
    "Fever and headache are much more typical than the uncommon encephalitis illustrated here. Symptoms can recur.", true);
  entry("toscana", "brain", "Toscana", "Toscana virus (TOSV)", "buds", "verify",
    "Reported in the Mediterranean region, often as meningitis. The brain view represents the less common encephalitic presentation.", true);
  entry("chandipura", "brain", "Chandipura", "Chandipura virus (CHPV)", "rod", "pulse",
    "Associated with acute encephalitis syndrome in India. The syndrome has several possible causes, so its name is not a specific diagnosis.", true);
  entry("hsv1", "brain", "Herpes simplex encephalitis", "Herpes simplex virus 1 (HSV-1)", "buds", "sweep",
    "HSV-1 is an important cause of sporadic encephalitis. This is a different presentation from a cold sore.");
  entry("hhv6", "brain", "Limbic encephalitis", "Human herpesvirus 6B (HHV-6B)", "buds", "echo",
    "A recognized complication after stem cell transplantation. Memory problems can accompany involvement of the limbic system.", true);
  entry("eva71", "brain", "Enterovirus A71", "EV-A71", "gem", "pulse",
    "Usually discussed in connection with hand, foot and mouth disease. Encephalitis is an unusual complication.", true);
  entry("parecho", "brain", "Parechovirus A3", "Human parechovirus 3 (HPeV-3)", "gem", "verify",
    "Neonatal encephalitis has been associated with white matter injury. The axons are a visual landmark, not a reconstruction of infant imaging.", true);
  entry("va1", "brain", "Astrovirus VA1", "Human astrovirus VA1 / HMO-C", "star", "verify",
    "A rare cause of encephalitis reported in immunocompromised people. Compare the classic intestinal astrovirus case.", true);
  entry("bodv", "brain", "Borna disease virus 1", "BoDV-1", "buds", "pulse",
    "Rare, severe human encephalitis has been documented in Germany. Case series describe progressive neurological impairment.", true);
  entry("vsbv", "brain", "Variegated squirrel bornavirus", "Variegated squirrel bornavirus 1 (VSBV-1)", "buds", "verify",
    "A small series linked this distinct bornavirus to severe human encephalitis. The few cases do not define a typical course.", true);
  entry("mumps", "brain", "Mumps", "Mumps virus", "buds", "echo",
    "Mumps can involve the central nervous system as well as the salivary glands. Encephalitis is less common than meningitis.");
  entry("rabies", "brain", "Rabies", "Rabies lyssavirus", "rod", "sweep",
    "Rabies affects the nervous system and is almost always fatal once symptoms appear. Resolving game alarms does not simulate recovery from rabies.");

  entry("flua", "lung", "Influenza A", "Seasonal influenza A virus", "buds", "sweep",
    "Influenza can cause pneumonia. This view focuses on inflammation around the gas-exchange surfaces.");
  entry("flub", "lung", "Influenza B", "Seasonal influenza B virus", "buds", "verify",
    "Influenza B can also involve the lower respiratory tract. Lung inflammation is not specific to influenza A.");
  entry("hmpv", "lung", "Metapneumovirus", "Human metapneumovirus (HMPV)", "buds", "echo",
    "Respiratory illness can include bronchiolitis or pneumonia. Compare this air-sac view with the RSV airway case.", true);
  entry("adeno", "lung", "Adenoviral pneumonia", "Respiratory adenovirus", "gem", "pulse",
    "Some adenoviruses are associated with pneumonia. Other types are better known for intestinal illness.");

  entry("rsv", "airway", "RSV", "Respiratory syncytial virus", "buds", "pulse",
    "Bronchiolitis, inflammation of the small airways, is an important presentation in infants.");
  entry("rhino", "airway", "Rhinovirus", "Human rhinovirus (HRV)", "gem", "sweep",
    "A common cause of colds. Airway symptoms can also include a flare of pre-existing asthma.");
  entry("hpiv", "airway", "Parainfluenza", "Human parainfluenza viruses (HPIV)", "buds", "verify",
    "Parainfluenza is associated with croup, which inflames the upper airway, and can also affect smaller airways.");
  entry("hbov", "airway", "Bocavirus 1", "Human bocavirus 1 (HBoV1)", "gem", "echo",
    "Linked to respiratory illness in children. Detection of residual viral material does not necessarily explain new symptoms.", true);
  entry("evd68", "airway", "Enterovirus D68", "EV-D68", "gem", "pulse",
    "Despite the enterovirus name, this virus is associated with respiratory illness that can include wheezing.", true);
  entry("nl63", "airway", "Coronavirus NL63", "Seasonal HCoV-NL63", "crown", "sweep",
    "One of four established seasonal human coronaviruses. Upper airway illness can include croup.", true);
  entry("hku1", "airway", "Coronavirus HKU1", "Seasonal HCoV-HKU1", "crown", "verify",
    "Often associated with cold-like illness. Lower respiratory disease can also occur. This is not SARS-CoV-2.", true);
  entry("oc43", "airway", "Coronavirus OC43", "Seasonal HCoV-OC43", "crown", "echo",
    "A seasonal coronavirus associated with respiratory symptoms. Compare with the separate COVID-19 pneumonia example.", true);
  entry("229e", "airway", "Coronavirus 229E", "Seasonal HCoV-229E", "crown", "pulse",
    "A familiar cause of the common cold, even if its name is less familiar. Symptoms can overlap those of rhinovirus.", true);

  entry("noro", "gut", "Norovirus", "Human noroviruses", "gem", "pulse",
    "Acute gastroenteritis often involves vomiting and diarrhea. The villi mark the small intestinal surface.");
  entry("rota", "gut", "Rotavirus A", "Group A rotavirus", "wheel", "echo",
    "A cause of gastroenteritis in young children. The small intestine normally absorbs fluid and nutrients.");
  entry("astro", "gut", "Classic astrovirus", "Human astroviruses 1-8", "star", "sweep",
    "Classic human astroviruses are associated with diarrheal illness. The VA1 brain example concerns a different lineage.", true);
  entry("sapo", "gut", "Sapovirus", "Human sapoviruses", "gem", "verify",
    "Like norovirus, this calicivirus can cause acute gastroenteritis. Symptoms alone may not separate the two.", true);
  entry("adf", "gut", "Enteric adenovirus", "Adenovirus F40 / F41", "gem", "echo",
    "These adenovirus types are associated with gastroenteritis, especially in children, rather than the respiratory example.", true);

  entry("hav", "liver", "Hepatitis A", "Hepatitis A virus (HAV)", "gem", "sweep",
    "Hepatitis means liver inflammation. Hepatitis A is an acute illness rather than a chronic infection.");
  entry("hbv", "liver", "Hepatitis B", "Hepatitis B virus (HBV)", "halo", "echo",
    "Hepatitis B can be acute or chronic. A quiet interval in the tissue does not establish that an infection has ended.");
  entry("hcv", "liver", "Hepatitis C", "Hepatitis C virus (HCV)", "halo", "verify",
    "Chronic liver inflammation can develop with few symptoms. This brief encounter does not model years of scarring.");
  entry("hdv", "liver", "Hepatitis D with B", "Hepatitis delta virus (HDV) with HBV", "halo", "pulse",
    "Hepatitis D occurs in the setting of hepatitis B. This is a combined context, not an independent D-only infection.", true);
  entry("hev", "liver", "Hepatitis E", "Hepatitis E virus (HEV)", "gem", "pulse",
    "Hepatitis E is often acute and self-limited, though some cases can be severe.");
  entry("rathev", "liver", "Rat hepatitis E", "Rocahepevirus ratti (HEV-C1)", "gem", "verify",
    "Distinct from the usual human hepatitis E viruses. Both acute and chronic hepatitis have been reported in people.", true);

  entry("cvb3", "heart", "Coxsackievirus B3", "Enterovirus B (CVB3)", "gem", "pulse",
    "Myocarditis is inflammation of the heart muscle. Coxsackie B viruses are one recognized cause.");
  entry("echo", "heart", "Echovirus", "Echoviruses", "gem", "echo",
    "These enteroviruses have been linked to myocarditis. Several different illnesses can produce similar inflammatory changes.", true);
  entry("cmv", "heart", "Cytomegalovirus", "Human cytomegalovirus (CMV)", "buds", "verify",
    "Myocarditis is an uncommon reported association. The scene emphasizes the tissue reaction rather than a diagnosis.");
  entry("ebv", "heart", "Epstein-Barr virus", "EBV", "buds", "sweep",
    "Best known for infectious mononucleosis, EBV has also been linked to uncommon cases of myocarditis.");
  entry("b19heart", "heart", "B19 and myocarditis", "Parvovirus B19 association", "host", "verify",
    "B19 material has also been found in healthy donor hearts. Detection alone does not establish that it caused myocarditis.", true);

  entry("vzv", "skin", "Chickenpox and shingles", "Varicella-zoster virus (VZV)", "buds", "echo",
    "The same virus is associated with the widespread blisters of chickenpox and the more localized eruption of shingles.");
  entry("cva16", "skin", "Hand, foot and mouth", "Coxsackievirus A16", "gem", "sweep",
    "A frequent cause of hand, foot and mouth disease. The rash can accompany painful sores in the mouth.");
  entry("cva6", "skin", "Coxsackievirus A6", "CVA6", "gem", "pulse",
    "Another cause of hand, foot and mouth disease, sometimes with a more extensive eruption.", true);
  entry("orf", "skin", "Orf", "Orf virus", "brick", "verify",
    "This parapoxvirus usually produces one or a few localized nodules rather than a widespread viral rash.", true);
  entry("molluscum", "skin", "Molluscum contagiosum", "Molluscum contagiosum virus", "brick", "echo",
    "A localized infection of the skin associated with small raised bumps, often with a central indentation.");
  entry("milker", "skin", "Milker's nodules", "Pseudocowpox virus", "brick", "sweep",
    "Another parapoxvirus-associated skin illness, often noticed as nodules on the hands. It is distinct from cowpox.", true);
  entry("hpv", "skin", "Common warts", "Cutaneous human papillomaviruses (HPV)", "gem", "verify",
    "Some types of HPV produce localized growths in the epidermis. This case concerns ordinary skin warts.");
  entry("measles", "skin", "Measles", "Measles virus (rubeola)", "buds", "pulse",
    "A widespread rash can follow fever and respiratory symptoms. It is one part of a systemic illness.");
  entry("rubella", "skin", "Rubella", "Rubella virus", "halo", "sweep",
    "A rash can accompany a mild fever. Similar names aside, measles and rubella are different diseases.");
  entry("roseola", "skin", "Roseola", "Human herpesviruses 6 and 7", "buds", "echo",
    "A childhood illness in which a rash often appears as the fever subsides. This is different from post-transplant encephalitis.");
  entry("b19", "skin", "Fifth disease", "Parvovirus B19", "gem", "sweep",
    "Also called erythema infectiosum. The characteristic cheek rash can be followed by a lacy rash elsewhere.");

  entry("chik", "joint", "Chikungunya", "Chikungunya virus (CHIKV)", "halo", "echo",
    "Pain in multiple joints can persist after the acute febrile illness. This example illustrates inflammation at the joint lining.");
  entry("mayaro", "joint", "Mayaro", "Mayaro virus (MAYV)", "halo", "pulse",
    "Fever and joint pain can resemble chikungunya. Persistent joint symptoms have also been described.", true);
  entry("ross", "joint", "Ross River", "Ross River virus (RRV)", "halo", "verify",
    "An important cause of polyarthritis in Australia. The view isolates one joint rather than the entire clinical syndrome.", true);
  entry("barmah", "joint", "Barmah Forest", "Barmah Forest virus (BFV)", "halo", "sweep",
    "An Australian alphavirus illness associated with rash and painful joints. Symptoms can overlap those of Ross River disease.", true);
  entry("sindbis", "joint", "Sindbis", "Sindbis virus (SINV)", "halo", "echo",
    "Fever, rash and joint symptoms are reported under regional names including Pogosta disease and Ockelbo disease.", true);
  entry("onyong", "joint", "O'nyong-nyong", "O'nyong-nyong virus (ONNV)", "halo", "pulse",
    "This lesser-known alphavirus has been associated with outbreaks of fever and pain in multiple joints in Africa.", true);

  entry("barrier", "stroma", "Barrier training", "No named infection", "fragment", "sweep",
    "The original stromal mission. Practice specificity and compare memory between waves without selecting a viral case.");
  entry("neural", "brain", "Brain training", "No named infection", "fragment", "sweep",
    "Learn the three compartments without a viral case: blood, perivascular space and neural tissue.");

  // Compact, offline reading keys. The source log has the full URLs and caveats.
  function reading(ids, source) {
    for (const id of ids.split(" ")) cases[id].source = source;
  }
  reading("covid", "Lung pathology in severe COVID-19. PubMed 35784976, 33279630.");
  reading("neurocovid", "COVID-19 neuropathology review and perivascular study. PubMed 34339563, 34769052.");
  reading("tumor infected", "CD8 recognition and cytolytic synapses: PMC7853123, PMC4101800, PMC3244531. The simplified targets and match rules are fictional.");
  reading("bacterial-lung bacterial-wound", "Complement and uptake: NCBI Bookshelf NBK27100, PMC7905230. Wound cleanup: PMC3596046. Fictional examples, not species or disease models.");
  reading("powassan stlouis lacrosse jamestown cache oropouche", "CDC disease-specific clinical signs and symptoms summaries.");
  reading("usutu westnile tbe", "Usutu, West Nile, and Tick-Borne Encephalitis Viruses. PMC9608063.");
  reading("japanese hsv1 mumps rabies", "Clinical reviews of viral encephalitis. PMC7173605, PMC5415352, PMC7149562.");
  reading("kunjin murray", "NSW Health, Murray Valley encephalitis fact sheet and Kunjin virus control guideline.");
  reading("snowshoe", "Meningoencephalitis case report from Manitoba. PMC5597862.");
  reading("toscana", "Review of Toscana virus in the Mediterranean. PMC11542635.");
  reading("chandipura", "WHO outbreak report on acute encephalitis syndrome in India, 2024-DON529.");
  reading("hhv6", "Transplantation and cellular therapy review. DOI 10.1016/j.jtct.2025.05.001.");
  reading("eva71 cva16 cva6", "CDC, Hand, Foot, and Mouth Disease: Causes and How It Spreads.");
  reading("parecho", "Neonatal encephalitis reports. DOI 10.1002/ana.21445 and 10.1212/wnl.0000000000000040.");
  reading("va1", "Astrovirus VA1/HMO-C in immunocompromised patients. PMC4345817.");
  reading("bodv vsbv", "German bornavirus encephalitis case series. PubMed 39028389, 26154788.");
  reading("flua flub hmpv adeno rsv rhino hpiv evd68", "CDC, About Pneumonia; respiratory virus reviews PMC7310941, PMC7182252.");
  reading("hbov", "Human bocaviruses and paediatric infections. PubMed 30948251.");
  reading("nl63 hku1 oc43 229e", "Respiratory viruses and seasonal coronaviruses. PMC7310941, PMC11944763.");
  reading("noro rota astro sapo adf", "Viral gastroenteritis reviews. PMC7151782, PMC11669399.");
  reading("hav hbv hcv hdv hev", "WHO, Viral hepatitis prevention overview and Hepatitis D fact sheet.");
  reading("rathev", "Review of human cases of rat hepatitis E. PubMed 41112694.");
  reading("cvb3 echo cmv ebv b19heart", "Myocarditis and viral associations. PMC8500164, PMC11650915.");
  reading("vzv orf molluscum milker hpv measles rubella roseola b19", "DermNet, Viral infections and the skin; PCDS, Viral exanthems.");
  reading("chik mayaro ross barmah sindbis onyong", "Arthritis and joint pain after alphavirus infections. PMC4685977, PMC8042844.");
  reading("neural", "CNS basement membranes and perivascular spaces. PMC11660997, PMC10222679.");
  reading("barrier", "Leukocyte adhesion and transmigration. PubMed 17717539.");

  function defaultEntry(c) {
    if (c.kind === "training") return "blood";
    return c.site === "brain" ? "pvs" : "tissue";
  }
  Object.assign(Lumen, { sites, cases, patterns, defaultEntry });
})();
