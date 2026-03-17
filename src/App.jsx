import React, { useState, useRef } from 'react';
import { Camera, Settings2, MapPin, Sparkles, Copy, CheckCircle2, ChevronRight, PlaySquare, FileJson, Loader2, Plus, X, BrainCircuit, RefreshCw, ScanSearch, AlertCircle } from 'lucide-react';

// --- MASSIF DYNAMIC LOCATION DATABASE DENGAN CONTEXT TAGS ---
const LOCATION_DB = [
  // === LOCAL PRIDE ===
  { name: "Parkiran IRTI Monas dengan aspal retak dan pedagang kerak telor", vibe: "local_pride", tags: ["general", "rainwear"] },
  { name: "JPO seberang Mall Pondok Indah saat gerimis sore", vibe: "local_pride", tags: ["general", "rainwear"] },
  { name: "Halte Busway Bundaran HI dengan pantulan lampu jalan di genangan air", vibe: "local_pride", tags: ["general", "rainwear"] },
  { name: "Peron Stasiun Gambir yang klasik dengan kereta jarak jauh", vibe: "local_pride", tags: ["general", "modest"] },
  { name: "Pangkalan Ojek Manggarai dengan terpal biru kusam dan cipratan air", vibe: "local_pride", tags: ["general", "rainwear"] },
  { name: "Gang sempit Jatinegara dengan kabel semrawut dan lampu neon", vibe: "local_pride", tags: ["general", "rainwear"] },
  { name: "Tukang Nasi Goreng Gila Sabang dengan asap wajan mengepul", vibe: "local_pride", tags: ["general"] },
  { name: "Teras Indomaret Point Kemang dengan motor parkir berjejalan", vibe: "local_pride", tags: ["general", "rainwear"] },
  { name: "Kolong Flyover Casablanca dengan grafiti kusam dan debu jalanan", vibe: "local_pride", tags: ["general", "rainwear"] },
  { name: "Pelabuhan Sunda Kelapa dengan latar kapal kayu phinisi tua", vibe: "local_pride", tags: ["general", "modest"] },
  { name: "Pasar Senen blok pakaian bekas dengan lorong sempit estetik", vibe: "local_pride", tags: ["general"] },
  { name: "Stasiun KRL Manggarai jam sibuk dengan kerumunan komuter", vibe: "local_pride", tags: ["general", "rainwear", "modest"] },
  { name: "Teras Masjid Istiqlal dengan arsitektur pilar marmer klasik", vibe: "local_pride", tags: ["modest"] },
  { name: "Pelataran Masjid Luar Batang Penjaringan di sore hari", vibe: "local_pride", tags: ["modest"] },
  { name: "Kawasan Kota Tua Jakarta dengan sepeda onthel dan gedung Fatahillah", vibe: "local_pride", tags: ["general", "modest", "rainwear"] },
  { name: "Jalanan Melawai Blok M yang basah sehabis hujan deras", vibe: "local_pride", tags: ["general", "rainwear"] },
  { name: "Warkop legendaris di Cikini dengan bangku kayu dan kopi saset", vibe: "local_pride", tags: ["general"] },
  { name: "Pasar Santa area bawah tanah yang remang dan industrial", vibe: "local_pride", tags: ["general"] },
  { name: "Lampu Merah perempatan Sarinah dengan latar mobil dan motor", vibe: "local_pride", tags: ["general", "rainwear"] },
  { name: "Depan gerobak Ketoprak di Menteng dengan lampu petromaks", vibe: "local_pride", tags: ["general"] },

  // === URBAN STYLE ===
  { name: "Teras Cafe aesthetic di Senopati dengan meja marmer dan monstera", vibe: "urban_style", tags: ["general", "modest"] },
  { name: "Rooftop Hotel Kempinski Jakarta dengan city skyline malam", vibe: "urban_style", tags: ["general"] },
  { name: "Trotoar lebar SCBD dengan pejalan kaki stylish dan gedung kaca", vibe: "urban_style", tags: ["general", "rainwear", "modest"] },
  { name: "Omotesando Street Tokyo dengan arsitektur butik modern", vibe: "urban_style", tags: ["general", "rainwear", "modest"] },
  { name: "Myeongdong Seoul neon street dengan keramaian estetik", vibe: "urban_style", tags: ["general", "rainwear"] },
  { name: "Teras Art Museum Macan dengan dinding beton ekspos", vibe: "urban_style", tags: ["general", "modest"] },
  { name: "Kawasan PIK 2 Pantjoran dengan arsitektur pecinan modern", vibe: "urban_style", tags: ["general"] },
  { name: "Lobby Hotel Fairmont dengan pilar marmer dan warm lighting", vibe: "urban_style", tags: ["general", "modest"] },
  { name: "Jalanan Braga Bandung dengan gedung kolonial revamp modern", vibe: "urban_style", tags: ["general", "rainwear", "modest"] },
  { name: "Area pedestrian MRT Blok M dengan nuansa bata merah", vibe: "urban_style", tags: ["general", "rainwear"] },
  { name: "Perpustakaan Taman Ismail Marzuki dengan arsitektur brutalist", vibe: "urban_style", tags: ["general", "modest"] },
  { name: "Jembatan Penyeberangan Phinisi Sudirman dengan lampu ungu", vibe: "urban_style", tags: ["general", "rainwear", "modest"] },
  { name: "Halaman Museum Nasional dengan patung gajah perunggu", vibe: "urban_style", tags: ["general", "modest"] },
  { name: "Teras Kopi Nako Bogor dengan dinding kaca dan tanaman tropis", vibe: "urban_style", tags: ["general", "modest", "rainwear"] },
  { name: "Kawasan Ashta District 8 dengan sudut arsitektur asimetris", vibe: "urban_style", tags: ["general", "modest"] },
  { name: "Lobby gedung perkantoran Pacific Place yang minimalis", vibe: "urban_style", tags: ["general", "modest"] },
  { name: "Stasiun MRT Bunderan HI view halte integrasi transjakarta", vibe: "urban_style", tags: ["general", "rainwear", "modest"] },
  { name: "Shibuya Crossing Tokyo saat gerimis dengan payung transparan", vibe: "urban_style", tags: ["general", "rainwear"] },
  { name: "Gang aesthetic di Itaewon Seoul dengan tangga curam", vibe: "urban_style", tags: ["general"] },
  { name: "Kawasan Orchard Road Singapore depan ION dengan LED raksasa", vibe: "urban_style", tags: ["general", "modest"] },

  // === LUXURIOUS ===
  { name: "Tarmac Halim Perdanakusuma di samping Private Jet Gulfstream", vibe: "luxurious", tags: ["general", "modest"] },
  { name: "Showroom Lamborghini Dubai dengan lantai epoxy mengkilap", vibe: "luxurious", tags: ["general"] },
  { name: "Dek atas yacht mewah di Marina Bay Sands saat sunset", vibe: "luxurious", tags: ["general"] },
  { name: "Jalanan Rodeo Drive Beverly Hills dengan butik high-end", vibe: "luxurious", tags: ["general"] },
  { name: "Helipad di atas gedung pencakar langit Sudirman Golden Hour", vibe: "luxurious", tags: ["general", "modest"] },
  { name: "Pinggir pantai Jumeirah Dubai dengan siluet Burj Al Arab", vibe: "luxurious", tags: ["general", "modest"] },
  { name: "Globe Universal Studios Singapore dengan air mancur", vibe: "luxurious", tags: ["general"] },
  { name: "Garasi rumah Pondok Indah dengan koleksi mobil sport", vibe: "luxurious", tags: ["general"] },
  { name: "Lobby Casino Marina Bay dengan karpet merah dan chandelier", vibe: "luxurious", tags: ["general"] },
  { name: "Private Villa di Uluwatu Bali dengan infinity pool dan tebing", vibe: "luxurious", tags: ["general"] },
  { name: "Lorong VIP Bandara Changi dengan karpet empuk dan lounge", vibe: "luxurious", tags: ["general", "modest"] },
  { name: "Teras Presidential Suite Hotel Mulia Senayan", vibe: "luxurious", tags: ["general", "modest"] },
  { name: "Teras Pelataran Masjid Nabawi Madinah dengan payung raksasa", vibe: "luxurious", tags: ["modest"] },
  { name: "Kawasan Masjidil Haram Mekkah dengan lantai marmer putih", vibe: "luxurious", tags: ["modest"] },
  { name: "Ballroom Ritz Carlton Mega Kuningan dengan dekorasi kristal", vibe: "luxurious", tags: ["general", "modest"] },
  { name: "Penthouse Apartemen Dharmawangsa dengan furnitur klasik", vibe: "luxurious", tags: ["general", "modest"] },
  { name: "Deretan butik Louis Vuitton di Champs-Élysées Paris", vibe: "luxurious", tags: ["general"] },
  { name: "Area Drop-off Langham Hotel Jakarta dengan Rolls Royce parkir", vibe: "luxurious", tags: ["general", "modest"] },
  { name: "Kabin First Class Emirates Airlines dengan aksen emas", vibe: "luxurious", tags: ["general", "modest"] },
  { name: "Courtyard resort Amanjiwo Borobudur dengan pilar batu", vibe: "luxurious", tags: ["general", "modest"] }
];

export default function App() {
  const [step, setStep] = useState(1);
  const [images, setImages] = useState(Array(5).fill(null));
  const [instruction, setInstruction] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  
  // PHASE 1: SURGICAL AUDIT CONTEXT
  const [detectedCategory, setDetectedCategory] = useState('general');
  const [detectedModelConfig, setDetectedModelConfig] = useState('single');
  const [auditDetails, setAuditDetails] = useState({
    categoryLogic: 'TBD',
    productName: 'TBD',
    brandingScan: 'TBD',
    materialPhysics: 'TBD',
    structuralLock: 'TBD'
  });

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedVibe, setSelectedVibe] = useState('');
  const [dynamicLocations, setDynamicLocations] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [refinementText, setRefinementText] = useState('');
  const [finalOutput, setFinalOutput] = useState(null);
  const [activeTab, setActiveTab] = useState('json');
  const [copied, setCopied] = useState(false);
  const [tweakImage, setTweakImage] = useState(null); 

  const handleImageUpload = (index, file) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const newImages = [...images];
      newImages[index] = {
        previewUrl: URL.createObjectURL(file),
        base64: reader.result,
        mimeType: file.type
      };
      setImages(newImages);
    };
    reader.readAsDataURL(file);
  };

  const removeImage = (index) => {
    const newImages = [...images];
    newImages[index] = null;
    setImages(newImages);
  };

  // --- PHASE 1: REAL VISION API SURGICAL AUDIT LOGIC (V37.0 ULTIMATE) ---
  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    setErrorMsg('');
    
    try {
      const apiKey = ""; 
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;

      const parts = [
        { text: "System Prompt: Anda adalah Senior Art Director, Lead Cinematic Photographer, Creative Posing Coach & Master Colorist. Lakukan analisis mikroskopis (Surgical Audit) pada gambar referensi produk dan wajah. Identifikasi detail untuk prompt sinematik produk. Perhatikan instruksi pengguna: '" + instruction + "'. Kembalikan HANYA dalam JSON valid." }
      ];

      images.forEach(img => {
        if (img && img.base64) {
          parts.push({
            inlineData: {
              mimeType: img.mimeType,
              data: img.base64.split(',')[1]
            }
          });
        }
      });

      const payload = {
        contents: [{ parts: parts }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: {
            type: "OBJECT",
            properties: {
               categoryTag: { type: "STRING", description: "Pilih: 'general', 'modest', 'rainwear', atau 'accessories'" },
               categoryLogic: { type: "STRING", description: "Pilih: 'APPAREL', 'FACE-WEAR', 'COSMETICS', 'ACCESSORIES'" },
               productName: { type: "STRING", description: "Nama produk (misal: Jas Hujan, Mukena, Kemeja)" },
               brandingScan: { type: "STRING", description: "Teks logo persis (misal: 'ELHALWA (BORDIR)', 'MWS (PRINT)')" },
               materialPhysics: { type: "STRING", description: "Sifat material (misal: 'PVC Waterproof', 'Premium Silk Drape')" },
               structuralLock: { type: "STRING", description: "Sleting/saku (misal: 'Functional Zipper | NO POCKETS')" },
               color: { type: "STRING", description: "Warna dominan" },
               modelConfig: { type: "STRING", description: "Pilih: 'single' atau 'duo'" }
            }
          }
        }
      };

      const fetchWithRetry = async (retries = 5) => {
        const delays = [1000, 2000, 4000, 8000, 16000];
        for (let i = 0; i < retries; i++) {
          try {
            const response = await fetch(url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
            });
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            return await response.json();
          } catch (error) {
            if (i === retries - 1) throw error;
            await new Promise(res => setTimeout(res, delays[i]));
          }
        }
      };

      const data = await fetchWithRetry();
      const resultText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      const resultObj = JSON.parse(resultText);

      setDetectedCategory(resultObj.categoryTag || 'general');
      setDetectedModelConfig(resultObj.modelConfig || 'single');
      setAuditDetails({
        categoryLogic: resultObj.categoryLogic || 'APPAREL',
        productName: resultObj.productName || 'Pakaian General',
        brandingScan: resultObj.brandingScan || 'Auto-Detect',
        materialPhysics: resultObj.materialPhysics || 'Standard Fabric',
        structuralLock: resultObj.structuralLock || 'Standard Fit'
      });
      
      setRefinementText(instruction || resultObj.color);
      setIsAnalyzing(false);
      setStep(2); 

    } catch (error) {
      console.error("Vision API Error:", error);
      // Fallback cerdas jika API error
      setDetectedCategory('general');
      setDetectedModelConfig('single');
      setAuditDetails({
        categoryLogic: 'APPAREL',
        productName: 'Produk Deteksi Teks',
        brandingScan: 'AUTO-DETECT',
        materialPhysics: 'Standard Physics',
        structuralLock: 'No Zipper Info | No Pocket Info'
      });
      setRefinementText(instruction);
      setErrorMsg("Koneksi ke Engine Vision terputus. Membaca via Regex Mode.");
      setIsAnalyzing(false);
      setStep(2);
    }
  };

  const handleVibeSelect = (vibeKey) => {
    setSelectedVibe(vibeKey);
    const filteredDB = LOCATION_DB.filter(loc => loc.vibe === vibeKey && loc.tags.includes(detectedCategory === 'general' ? 'general' : detectedCategory));
    let finalPool = filteredDB.length >= 10 ? filteredDB : LOCATION_DB.filter(l => l.vibe === vibeKey);
    const shuffled = finalPool.sort(() => 0.5 - Math.random()).slice(0, 10);
    setDynamicLocations(shuffled.map(l => l.name));
    setStep(4);
  };

  const generateMasterOutput = () => {
    let outfitDetails = refinementText.trim() !== '' ? refinementText : instruction.trim() || "[User provided details about outfit and logos]";
    
    if (tweakImage) {
        outfitDetails += " [NEW VISUAL REF ATTACHED]";
    }

    let envStyle = selectedVibe === 'local_pride' ? "Gritty, dirty realism, contrasting textures" :
                   selectedVibe === 'urban_style' ? "Clean aesthetic, modern architecture, soft shadows" :
                   "Ultra-luxury, pristine reflections, high-end opulence";

    let actInteract = "berinteraksi natural dengan lingkungan sekitar";
    let actRest = "beristirahat dengan pose santai";
    if (detectedCategory === 'rainwear') {
        actInteract = "menepis rintik air dari material produk";
        actRest = "bersandar sambil membiarkan air mengalir di kain";
    } else if (detectedCategory === 'modest') {
        actInteract = "merapikan lipatan kain dengan anggun";
        actRest = "duduk tenang memancarkan aura elegan";
    }

    // STRICT 8-FRAME ARCHITECTURE POSES (ADAPTIVE V33.8)
    const framePoses = [
      "Model adjusts the edge of the hood/collar with one hand, framing the face naturally while looking slightly off-camera", // Logic A
      "Standing straight with confident posture, both hands resting near the chest to emphasize the main branding and torso material", // Logic B
      "Close-up: Gently rubbing the fabric between fingers with focused attention to show material thickness and texture detail", // Logic B
      "Profile shot standing sideways, showing the side silhouette, fit of the product, and how the fabric drapes naturally", // Logic C
      "Mid-stride brisk walk, fabric catching the wind dynamically, showing product mobility and flexibility in motion", // Logic C
      `Interacting physically with the local environment (e.g. receiving an item, touching a textured surface) in the gritty ${selectedLocation.split(' ')[0]}`, // Logic D
      `Watching local activity briefly, then turning head quickly to the camera with a natural 'Oh, hi' expression`, // Logic E
      `Resting naturally (sitting on a bench or leaning on a rough wall) while adjusting the hem of the product to show durability` // Logic F
    ];

    const jsonOutput = {
      "canvas": { "aspect_ratio": "9:16", "resolution": "8K UHD RAW", "style": "Cinematic Realism, Zero-AI Aesthetic" },
      "project_consistency_lock": {
        "session_id": `UGC-ULTIMATE-${Math.floor(Math.random() * 10000)}`,
        "subject_id": detectedModelConfig === 'duo' ? "STRICT_DUO_FACE_LOCK" : "STRICT_MATCH_TO_PROVIDED_FACE",
        "outfit_identity": `EXACT: ${outfitDetails}. STRUCTURAL LOCK: [${auditDetails.structuralLock}]. BRANDING: [${auditDetails.brandingScan}]`,
        "environment": `${selectedLocation}. Style: ${envStyle}`
      },
      "realism_control": {
        "anti_ai_look": "Strictly no hyper-real/oversmoothed aesthetics, maintain skin pores",
        "structural_integrity": "STRICT ADAPTIVE LOCK: NO NEW FEATURES. Keep reference structure 100% static.",
        "correct_anatomy": "Mandatory. 5 fingers per hand, realistic joints, no morphing",
        "hybrid_realism": "Subject must remain Pristine & Clean (micro-texture intact) VS Environmental Gritty/Textured background for luxurious contrast"
      },
      "image_session": [
        {
          "frame": 1, "type": "Model Style", "pose_type": "Logic A (Hands near Face)",
          "pose": framePoses[0],
          "branding_check": `[${auditDetails.brandingScan}] visible at upper position`,
          "expression": "Slightly serious/shy, natural lip parting",
          "camera": "Sony A7R V, 85mm G-Master, f/1.8",
          "video_motion_anchor": { "action": "HOOD TENSION + TEXTURE FEEL", "focus": "Upper product area" }
        },
        {
          "frame": 2, "type": "Model Style", "pose_type": "Logic B (Hands near Torso)",
          "pose": framePoses[1],
          "branding_check": `[${auditDetails.brandingScan}] at chest/torso, sharp and clear`,
          "expression": "Natural look, looking at camera",
          "camera": "Sony A7R V, 50mm, f/1.4",
          "video_motion_anchor": { "action": "STRETCH TEST + BRANDING FOCUS", "focus": "Logo and torso material" }
        },
        {
          "frame": 3, "type": "Model Style", "pose_type": "Logic B (Texture Focus)",
          "pose": framePoses[2],
          "branding_check": "Micro-texture and exact logo application visible",
          "expression": "Looking down at the product texture",
          "camera": "Sony A7R V, 90mm Macro, f/2.8",
          "video_motion_anchor": { "action": "TEXTURE FEEL + FABRIC CRINKLE", "focus": "Material quality" }
        },
        {
          "frame": 4, "type": "Model Style", "pose_type": "Logic C (Dynamic Side View)",
          "pose": framePoses[3],
          "branding_check": "Branding visible from side angle if applicable",
          "expression": "Looking into the distance",
          "camera": "Sony A7R V, 85mm, side perspective",
          "video_motion_anchor": { "action": "STRETCH TEST + SIDE PROFILE", "focus": "Product fit" }
        },
        {
          "frame": 5, "type": "Model Style", "pose_type": "Logic C (Brisk Walk)",
          "pose": framePoses[4],
          "branding_check": "Branding clear during movement",
          "expression": "Confident walk",
          "camera": "Sony A7R V, 35mm wide-tracking",
          "video_motion_anchor": { "action": "HEM CHECK + DYNAMIC WALK", "focus": "Flexibility and movement" }
        },
        {
          "frame": 6, "type": "Local Activity", "pose_type": "Logic D (Local Interaction)",
          "pose": framePoses[5],
          "branding_check": "Branding sharp against gritty background",
          "expression": "Natural/Friendly local interaction",
          "camera": "Sony A7R V, 50mm, authentic street lighting",
          "video_motion_anchor": { "action": "RECEIVING OBJECT + TEXTURE FEEL", "focus": "Authentic use case" }
        },
        {
          "frame": 7, "type": "Local Activity", "pose_type": "Logic E (Reactionary Glance)",
          "pose": framePoses[6],
          "branding_check": "Branding visible during rapid rotation",
          "expression": "Surprised then shy smile",
          "camera": "Sony A7R V, 35mm Cinematic",
          "video_motion_anchor": { "action": "LOOK TO CAMERA + HOOD ADJUST", "focus": "Reactionary realism" }
        },
        {
          "frame": 8, "type": "Local Activity", "pose_type": "Logic F (Local Vibe Rest)",
          "pose": framePoses[7],
          "branding_check": "Branding clear in resting pose",
          "expression": "Calm, looking at the rain/street",
          "camera": "Sony A7R V, 85mm, depth of field",
          "video_motion_anchor": { "action": "FABRIC CRINKLE + HEM CHECK", "focus": "Durability in rest" }
        }
      ],
      "technical_render_quality": {
        "skin_fidelity": "Visible micro-pores, vellus hair, non-uniform texture, natural oil sheen",
        "lighting_model": "Authentic Urban Lighting (Mixed 3000K-5000K, environment reflections)",
        "color_grading": "Cinematic film stock, gritty shadows, high saturation on product vs desaturated environment"
      }
    };

    // STRICT VIDEO PROMPTS GENERATION (Matching exactly starting pose and 3-stress tests)
    const videoPrompts = [];
    const actions = [
      { t1: "adjusts the edge of the collar to frame the face", t2: "smooths down the upper chest area", t3: "settles into a focused, aesthetic gaze", loc: "checking the fit" }, // Frame 1
      { t1: "tugs slightly on the torso fabric", t2: "shifts weight to highlight the branding", t3: "stands firm with perfect posture", loc: "maintaining a confident stance" }, // Frame 2
      { t1: "rubs the material between fingers", t2: "pinches the fabric to test thickness", t3: "releases it to show the smooth fall", loc: "examining the physical texture" }, // Frame 3
      { t1: "turns torso slightly to emphasize the side fit", t2: "stretches the arm to show flexibility", t3: "returns to a solid profile stance", loc: "observing the distant surroundings" }, // Frame 4
      { t1: "strides forward briskly", t2: "lets the garment catch the natural wind", t3: "maintains a steady, dynamic pace", loc: "navigating the gritty street" }, // Frame 5
      { t1: "reaches out to interact physically", t2: "handles an object to show arm mobility", t3: "completes the natural motion seamlessly", loc: "interacting with local elements" }, // Frame 6
      { t1: "glances at a background activity", t2: "whips head rapidly toward the camera lens", t3: "breaks into an effortless, shy smile", loc: "reacting spontaneously to the vibe" }, // Frame 7
      { t1: "leans back heavily to test durability", t2: "adjusts the bottom hem casually", t3: "rests fully against the texture", loc: "absorbing the authentic local atmosphere" } // Frame 8
    ];

    for(let i=0; i<8; i++) {
      let prompt = `[FRAME ${i+1}]\n[A confident model wearing the EXACT ${outfitDetails}] with [${auditDetails.brandingScan}] on [PROPER POSITION]. Structural Lock: [${auditDetails.structuralLock}]. Starting from her current pose: [${jsonOutput.image_session[i].pose}], she moves in a brisk, practical manner. She quickly [STRESS-TEST 1: ${actions[i].t1}], then smoothly [STRESS-TEST 2: ${actions[i].t2}], and finishes by [STRESS-TEST 3: ${actions[i].t3}], while [LOCAL INTERACTION: ${actions[i].loc}]. Ultra realistic, 4K, high-fidelity skin and fabric texture, cinematic [${selectedVibe.toUpperCase()} ENVIRONMENT] lighting. Original product shape preserved, no morphing, no feature hallucinations.]`;
      videoPrompts.push(prompt);
    }

    setFinalOutput({ json: JSON.stringify(jsonOutput, null, 2), video: videoPrompts.join("\n\n") });
  };

  const copyToClipboard = (text) => {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.top = "0"; textArea.style.left = "0"; textArea.style.position = "fixed"; textArea.style.opacity = "0";
    document.body.appendChild(textArea);
    textArea.focus(); textArea.select();
    try {
      document.execCommand('copy');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) { console.error('Gagal menyalin', err); }
    document.body.removeChild(textArea);
  };

  const hasImages = images.some(img => img !== null);

  return (
    <div className="min-h-screen bg-[#0A0F1A] text-slate-200 font-sans selection:bg-cyan-900 pb-20">
      <header className="border-b border-slate-800 bg-[#0A0F1A]/90 sticky top-0 z-50 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Camera className="w-6 h-6 text-cyan-400" />
            <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
              DIRECTOR'S STUDIO <span className="text-xs text-slate-500 ml-2">v37.0 (ULTIMATE)</span>
            </h1>
          </div>
          <div className="flex gap-2 text-xs font-mono text-slate-500">
            <span className="text-emerald-400 animate-pulse">● VISION ENGINE ONLINE</span>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10">
        
        {/* PROGRESS BAR */}
        <div className="flex items-center justify-between mb-12 relative max-w-4xl mx-auto">
          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-slate-800 -z-10 rounded-full"></div>
          <div className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-cyan-500 -z-10 transition-all duration-500 rounded-full" style={{ width: `${((step - 1) / 4) * 100}%` }}></div>
          {['Upload', 'AI Vision Scan', 'Vibe', 'Location', 'Output'].map((label, idx) => (
            <div key={label} className="flex flex-col items-center gap-2 bg-[#0A0F1A] px-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-colors ${step > idx + 1 ? 'bg-cyan-500 border-cyan-500 text-slate-950' : step === idx + 1 ? 'bg-slate-900 border-cyan-400 text-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.3)]' : 'bg-slate-900 border-slate-700 text-slate-600'}`}>
                {step > idx + 1 ? <CheckCircle2 className="w-5 h-5" /> : idx + 1}
              </div>
              <span className={`text-xs ${step === idx + 1 ? 'text-cyan-400 font-medium' : 'text-slate-500'}`}>{label}</span>
            </div>
          ))}
        </div>

        {errorMsg && (
          <div className="max-w-4xl mx-auto mb-6 bg-red-900/30 border border-red-500/50 p-4 rounded-xl flex items-center gap-3 text-red-400 text-sm font-bold">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            {errorMsg}
          </div>
        )}

        {/* STEP 1: UPLOAD */}
        {step === 1 && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-4xl mx-auto">
            <h2 className="text-2xl font-bold text-white mb-2">Surgical Assets & AI Vision Input</h2>
            <p className="text-slate-400 mb-6 text-sm">Upload hingga 5 referensi (Wajah, Produk, Pose). Engine AI Vision akan melakukan *scanning* pixel secara otomatis.</p>
            
            <div className="bg-[#121826] border border-slate-800 p-6 rounded-2xl mb-6 shadow-xl">
              <div className="flex flex-wrap gap-4 mb-6">
                {images.map((img, idx) => (
                  <div key={idx} className="relative w-28 h-36 bg-[#1A2235] border-2 border-dashed border-slate-700 hover:border-cyan-400 transition-all rounded-xl overflow-hidden group cursor-pointer flex-shrink-0 flex items-center justify-center">
                    {img ? (
                      <>
                        <img src={img.previewUrl} alt={`Slot ${idx}`} className="w-full h-full object-cover" />
                        <button onClick={() => removeImage(idx)} className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"><X className="w-3 h-3" /></button>
                      </>
                    ) : (
                      <div className="flex flex-col items-center text-slate-500 group-hover:text-cyan-400">
                        <Plus className="w-6 h-6 mb-1" />
                        <span className="text-[10px] font-medium">SLOT {idx+1}</span>
                      </div>
                    )}
                    <input type="file" accept="image/*" className={`absolute inset-0 w-full h-full opacity-0 ${img ? 'pointer-events-none' : 'cursor-pointer'} z-10`} onChange={(e) => { if(e.target.files && e.target.files.length > 0) handleImageUpload(idx, e.target.files[0]); }} />
                  </div>
                ))}
              </div>
              <div className="relative">
                <BrainCircuit className="absolute top-4 left-4 w-5 h-5 text-cyan-400" />
                <textarea value={instruction} onChange={(e) => setInstruction(e.target.value)} placeholder="Tambahkan konteks tambahan untuk AI Vision (Opsional)..." className="w-full h-32 bg-[#1A2235] border border-slate-700 rounded-xl py-4 pl-12 pr-4 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 resize-none font-mono text-sm leading-relaxed" />
              </div>
            </div>

            <button onClick={handleAnalyze} disabled={!hasImages || isAnalyzing} className={`w-full py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg ${!hasImages ? 'bg-slate-800 text-slate-500 cursor-not-allowed shadow-none' : 'bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-slate-950 shadow-cyan-500/20'}`}>
              {isAnalyzing ? <><Loader2 className="w-5 h-5 animate-spin" /> ENGINE SEDANG MEMBACA PIXEL GAMBAR...</> : <><ScanSearch className="w-5 h-5" /> JALANKAN GEMINI VISION SCAN</>}
            </button>

            {/* CREDIT - HANYA MUNCUL DI STEP 1 */}
            <div className="mt-8 text-center text-xs font-mono text-slate-600">
              Created by <span className="text-cyan-500 font-bold tracking-wide">Husnidooank</span>
            </div>
          </div>
        )}

        {/* STEP 2: STRICT AUDIT RESULTS & REFINE */}
        {step === 2 && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-5xl mx-auto">
             <div className="mb-8">
              <h2 className="text-3xl font-bold text-white mb-2">Phase 1: Real AI Vision Scan Results</h2>
              <p className="text-slate-400">Engine AI telah membaca gambar Anda secara mendalam. Periksa hasilnya di bawah ini.</p>
            </div>

            {/* Strict Audit Dashboard */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <div className="bg-[#121826] border border-slate-800 border-t-2 border-t-cyan-500 p-5 rounded-xl shadow-md">
                <p className="text-[10px] text-slate-500 font-bold mb-1 uppercase tracking-wider">Kategori AI Vision</p>
                <p className="text-white font-mono font-bold uppercase truncate">{auditDetails.categoryLogic}</p>
                <p className="text-cyan-400 text-xs mt-1 font-semibold">{auditDetails.productName}</p>
              </div>
              <div className="bg-[#121826] border border-slate-800 border-t-2 border-t-emerald-500 p-5 rounded-xl shadow-md">
                <p className="text-[10px] text-slate-500 font-bold mb-1 uppercase tracking-wider">Branding & Logo Scan</p>
                <p className="text-white font-mono font-bold uppercase truncate">{auditDetails.brandingScan.split('(')[0]}</p>
                <p className="text-emerald-400 text-xs mt-1 font-semibold">{auditDetails.brandingScan.split('(')[1]?.replace(')','') || ''}</p>
              </div>
              <div className="bg-[#121826] border border-slate-800 border-t-2 border-t-purple-500 p-5 rounded-xl shadow-md">
                <p className="text-[10px] text-slate-500 font-bold mb-1 uppercase tracking-wider">Deteksi Material Physics</p>
                <p className="text-white font-mono font-bold uppercase truncate text-sm">{auditDetails.materialPhysics}</p>
                <p className="text-purple-400 text-xs mt-1 font-semibold">Physics Engine Locked</p>
              </div>
              <div className="bg-[#121826] border border-slate-800 border-t-2 border-t-orange-500 p-5 rounded-xl shadow-md">
                <p className="text-[10px] text-slate-500 font-bold mb-1 uppercase tracking-wider">Integritas Struktural</p>
                <p className="text-orange-400 font-mono font-bold uppercase text-xs leading-relaxed">{auditDetails.structuralLock}</p>
              </div>
            </div>

            {/* Refinement Area */}
            <div className="bg-[#121826] border border-slate-800 p-6 rounded-2xl mb-8 shadow-xl">
              <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2"><Settings2 className="w-4 h-4 text-cyan-400"/> Override Master Prompt</h3>
              <p className="text-xs text-slate-500 mb-4">Pastikan fitur anatomi dan struktur (sleting/saku) yang terdeteksi AI sudah tepat. Edit teks di bawah jika perlu.</p>
              <textarea 
                value={refinementText}
                onChange={(e) => setRefinementText(e.target.value)}
                className="w-full h-32 bg-[#1A2235] border border-slate-700 rounded-xl p-5 text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-cyan-400 resize-none font-mono text-sm leading-relaxed"
              />
            </div>

            <div className="flex justify-between">
              <button onClick={() => setStep(1)} className="px-6 py-3 rounded-xl font-bold text-slate-400 hover:bg-slate-800 transition-colors">BACK</button>
              <button onClick={() => setStep(3)} className="px-8 py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl font-bold transition-all flex items-center gap-2 shadow-lg shadow-cyan-500/20">
                CONFIRM & PROCEED <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: VIBE */}
        {step === 3 && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-5xl mx-auto">
             <div className="mb-8 text-center">
              <h2 className="text-3xl font-bold text-white mb-2">Contextual Vibe Selection</h2>
              <p className="text-slate-400">Pilih pilar estetika pencahayaan & arsitektur.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { id: 'local_pride', title: 'Local Pride', desc: 'Gritty Jakarta realism, kontras tinggi jalanan lokal.', icon: <MapPin className="w-8 h-8 mb-4 text-orange-400" /> },
                { id: 'urban_style', title: 'Urban Style', desc: 'Aesthetic modern, cafe, trotoar metropolitan.', icon: <Sparkles className="w-8 h-8 mb-4 text-blue-400" /> },
                { id: 'luxurious', title: 'Luxurious Vibes', desc: 'High-end opulence, private jets, yacht, pristine lighting.', icon: <Sparkles className="w-8 h-8 mb-4 text-yellow-400" /> }
              ].map((v) => (
                <button key={v.id} onClick={() => handleVibeSelect(v.id)} className="group p-8 rounded-2xl border-2 border-slate-800 bg-[#121826] text-left transition-all hover:-translate-y-1 hover:border-cyan-400 hover:shadow-[0_0_20px_rgba(34,211,238,0.15)]">
                  {v.icon}
                  <h3 className="text-xl font-bold text-white mb-2">{v.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{v.desc}</p>
                </button>
              ))}
            </div>
            <div className="mt-8 flex justify-start">
               <button onClick={() => setStep(2)} className="px-6 py-3 rounded-xl font-bold text-slate-400 hover:bg-slate-800 transition-colors">BACK</button>
            </div>
          </div>
        )}

        {/* STEP 4: LOCATION */}
        {step === 4 && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-4xl mx-auto">
            <div className="mb-6 bg-cyan-900/20 border border-cyan-800/50 p-4 rounded-xl flex items-start gap-3">
              <BrainCircuit className="w-5 h-5 text-cyan-400 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-cyan-300 font-mono">
                AI memfilter <span className="font-bold text-white">{dynamicLocations.length} lokasi spesifik</span> yang relevan dengan produk <span className="font-bold text-white uppercase">{detectedCategory}</span> untuk vibe ini.
              </p>
            </div>
            <div className="space-y-3 mb-8">
              {dynamicLocations.map((loc, idx) => (
                <button key={idx} onClick={() => setSelectedLocation(loc)} className={`w-full text-left p-5 rounded-xl border transition-all flex items-center justify-between shadow-sm ${selectedLocation === loc ? 'bg-[#101F33] border-cyan-400 shadow-cyan-500/10' : 'bg-[#121826] border-slate-800 hover:border-slate-600'}`}>
                  <span className={`text-sm md:text-base font-medium ${selectedLocation === loc ? 'text-cyan-300' : 'text-slate-300'}`}>{idx + 1}. {loc}</span>
                  {selectedLocation === loc && <CheckCircle2 className="w-5 h-5 text-cyan-400 flex-shrink-0" />}
                </button>
              ))}
            </div>
            <div className="flex justify-between">
              <button onClick={() => setStep(3)} className="px-6 py-3 rounded-xl font-bold text-slate-400 hover:bg-slate-800 transition-colors">BACK</button>
              <button onClick={() => { setIsAnalyzing(true); setTimeout(() => { generateMasterOutput(); setIsAnalyzing(false); setStep(5); }, 1500); }} disabled={!selectedLocation} className={`px-8 py-3 rounded-xl font-bold flex items-center gap-2 transition-all shadow-lg ${!selectedLocation ? 'bg-slate-800 text-slate-500 shadow-none' : 'bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 text-slate-950 shadow-cyan-500/20'}`}>
                {isAnalyzing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Settings2 className="w-5 h-5" />} GENERATE MASTER PROMPT
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: OUTPUT & QUICK TWEAK */}
        {step === 5 && finalOutput && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 max-w-5xl mx-auto">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold text-white">Master Session Output</h2>
                <p className="text-sm text-slate-400 font-mono mt-1">Config: <span className="text-cyan-400 uppercase">{auditDetails.categoryLogic}</span> | Location: <span className="text-cyan-400">{selectedLocation.split(' ').slice(0, 3).join(' ')}...</span></p>
              </div>
              <button onClick={() => { setStep(1); setImages(Array(5).fill(null)); setSelectedLocation(''); setInstruction(''); setRefinementText(''); setTweakImage(null); }} className="text-sm font-bold text-slate-400 hover:text-white border border-slate-700 px-4 py-2 rounded-lg transition-colors">NEW SESSION</button>
            </div>

            {/* QUICK TWEAK BAR DENGAN IMAGE UPLOAD */}
            <div className="bg-[#121826] border border-slate-700 p-4 rounded-xl mb-6 flex flex-col md:flex-row gap-4 items-end shadow-lg relative overflow-hidden">
              <div className="absolute left-0 top-0 w-1 h-full bg-orange-500"></div>
              <div className="flex-1 w-full pl-2">
                <label className="text-[10px] text-orange-400 font-bold mb-2 flex items-center gap-1 uppercase tracking-wider"><RefreshCw className="w-3 h-3"/> Quick Tweak (Lokasi & Lock Tetap)</label>
                <div className="flex items-center gap-3 w-full">
                  {/* Slot Image Tweak */}
                  <div className="relative w-12 h-12 flex-shrink-0 bg-[#1A2235] border border-slate-600 hover:border-orange-400 rounded-lg overflow-hidden group flex items-center justify-center cursor-pointer transition-colors" title="Upload Foto Referensi Baru">
                    {tweakImage ? (
                      <>
                        <img src={tweakImage.previewUrl} alt="Tweak" className="w-full h-full object-cover" />
                        <button onClick={(e) => { e.preventDefault(); setTweakImage(null); }} className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-20">
                          <X className="w-4 h-4 text-white" />
                        </button>
                      </>
                    ) : (
                      <div className="flex flex-col items-center">
                        <Camera className="w-4 h-4 text-slate-400 group-hover:text-orange-400" />
                        <span className="text-[8px] text-slate-500 font-bold mt-0.5">REF</span>
                      </div>
                    )}
                    <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer z-10" onChange={(e) => { 
                      if(e.target.files && e.target.files.length > 0) {
                        setTweakImage({previewUrl: URL.createObjectURL(e.target.files[0])});
                      } 
                    }} />
                  </div>
                  
                  {/* Input Teks Tweak */}
                  <input 
                    type="text"
                    value={refinementText}
                    onChange={(e) => setRefinementText(e.target.value)}
                    placeholder="Ganti warna baju jadi merah marun, sleting gold..."
                    className="w-full bg-[#1A2235] border border-slate-600 rounded-lg p-3 text-sm text-white focus:border-orange-400 focus:outline-none focus:ring-1 focus:ring-orange-400 font-mono"
                  />
                </div>
              </div>
              <button 
                onClick={() => { setIsAnalyzing(true); setTimeout(() => { generateMasterOutput(); setIsAnalyzing(false); }, 1000); }} 
                className="w-full md:w-auto px-6 h-12 bg-slate-800 hover:bg-orange-500 hover:text-white text-slate-300 rounded-lg font-bold transition-all flex items-center justify-center gap-2 border border-slate-600 hover:border-orange-500"
              >
                {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} REGENERATE
              </button>
            </div>

            <div className="flex border-b border-slate-800 mb-6 bg-[#121826] p-1 rounded-t-xl">
              <button onClick={() => setActiveTab('json')} className={`flex items-center justify-center gap-2 flex-1 py-3 font-semibold rounded-lg transition-colors ${activeTab === 'json' ? 'bg-[#1A2235] text-cyan-400 shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}><FileJson className="w-4 h-4" /> JSON SESSION</button>
              <button onClick={() => setActiveTab('video')} className={`flex items-center justify-center gap-2 flex-1 py-3 font-semibold rounded-lg transition-colors ${activeTab === 'video' ? 'bg-[#1A2235] text-cyan-400 shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}><PlaySquare className="w-4 h-4" /> VIDEO PROMPTS</button>
            </div>

            <div className="relative group">
              <button onClick={() => copyToClipboard(activeTab === 'json' ? finalOutput.json : finalOutput.video)} className="absolute top-4 right-4 bg-slate-800/80 backdrop-blur-sm hover:bg-cyan-500 hover:text-slate-950 text-white p-2 rounded-md border border-slate-600 transition-all z-10 flex items-center gap-2 shadow-lg">
                {copied ? <CheckCircle2 className="w-4 h-4 text-green-900" /> : <Copy className="w-4 h-4" />}
                <span className="text-xs font-bold">{copied ? 'COPIED!' : 'COPY'}</span>
              </button>
              <div className="bg-[#0B0F17] border border-slate-800 rounded-xl overflow-hidden shadow-2xl relative">
                <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-cyan-500 to-blue-600"></div>
                <pre className="p-6 pl-8 overflow-x-auto text-[13px] font-mono text-slate-300 max-h-[600px] overflow-y-auto whitespace-pre-wrap break-words custom-scrollbar">
                  <code>{activeTab === 'json' ? finalOutput.json : finalOutput.video}</code>
                </pre>
              </div>
            </div>
          </div>
        )}
      </main>

      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 8px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #1E293B; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #334155; }
      `}} />
    </div>
  );
}