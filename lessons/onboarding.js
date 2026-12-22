// Who sees the "first 5 minutes" card. `get` reads a saved value (null when there is none).
// 'show' stays until the person dismisses it. Anyone who already used GitEase is not treated as new.
const TRACES=['ge','ge-last','ge-ch','ge-miss','ge-fmiss','ge-theme','ge-lang','ge-badges'];
export function onboardState(get){
  return get('ge-onboard')||(TRACES.some(k=>get(k)!=null)?'done':'show');
}
