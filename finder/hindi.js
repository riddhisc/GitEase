// Hindi (beta) support for the Finder: everyday Hindi words mapped to the English words the intents use.
// It lets someone type "मेरा आखिरी कमिट कैसे हटाऊं" and get an answer. Commands and answers stay in English.
// A word matches if what you typed STARTS with it, so हटा also covers हटाऊं, हटाएं, हटाना. Nukta and chandrabindu are ignored.
// NOT yet checked by a native reader: please review, and add the words you would really type.
export const HI_WORDS={
  'कमिट':'commit','कमिट्स':'commit','सेव':'commit','ब्रांच':'branch','ब्रैंच':'branch','मर्ज':'merge','रिबेस':'rebase','स्टैश':'stash','टैग':'tag','पुश':'push','पुल':'pull','अपलोड':'push','डाउनलोड':'pull',
  'फाइल':'file','फ़ाइल':'file','रिपॉजिटरी':'repo','रिपोजिटरी':'repo','रेपो':'repo','प्रोजेक्ट':'repo','फोल्डर':'repo','गिटहब':'github','कॉन्फ्लिक्ट':'conflict','कन्फ्लिक्ट':'conflict','टकराव':'conflict',
  'हटा':'delete','डिलीट':'delete','मिटा':'delete','हट':'delete','वापस':'back','पुराना':'old','पुरानी':'old','पुराने':'old','खो':'lost','गुम':'lost','गायब':'lost','गलत':'wrong','गलती':'wrong',
  'आखिरी':'last','आखरी':'last','अंतिम':'last','पिछला':'last','पिछली':'last','पिछले':'last','पासवर्ड':'password','सीक्रेट':'secret','बदलाव':'changes','अनडू':'undo','पूर्ववत':'undo','रद्द':'cancel',
  'नाम':'name','ईमेल':'email','नई':'new','नया':'new','बनाऊं':'create','बनाना':'create','बनाएं':'create','देखना':'show','दिखाओ':'show','इतिहास':'history','अलग':'separate','दो':'two','बदल':'change','मैसेज':'message','संदेश':'message','रिजेक्ट':'reject','एरर':'error','त्रुटि':'error','फेल':'fail','असफल':'fail','स्टेज':'stage',
};
// Filler words that carry no meaning for matching.
export const HI_STOP=new Set('मेरा मेरी मेरे मैं हम कैसे कैसा क्या को का की के में से है हैं था थी थे गया गई गए कर करें करूं करना चाहिए चाहता चाहती चाहते पर और लेकिन तो भी ही यह वह इस उस एक कृपया प्लीज़ प्लीज हो दिया दी लिया लिये'.split(' '));
export const norm=w=>w.replace(/[\u093c\u0901\u0902\u0903]/g,'');   // nukta, chandrabindu, anusvara, visarga
const KEYS=Object.keys(HI_WORDS).map(norm).sort((a,b)=>b.length-a.length);
const MAP=Object.fromEntries(Object.entries(HI_WORDS).map(([k,v])=>[norm(k),v]));
export const hindiStem=w=>{w=norm(w);const k=KEYS.find(k=>w.startsWith(k));return k?MAP[k]:w};
