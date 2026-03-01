export interface EnvironmentalFactor {
  id: string;
  label: string;
  category: 'חומר' | 'מזג אוויר' | 'תוספות' | 'יצירתי';
  modifier: number;
  description: string;
  conflictGroup?: string;
}

export const PREDEFINED_FACTORS: EnvironmentalFactor[] = [
  // חומרים
  { id: 'paper_standard', label: 'נייר מדפסת רגיל', category: 'חומר', modifier: 1.0, description: 'משקל וחיכוך סטנדרטיים', conflictGroup: 'material' },
  { id: 'paper_bristol', label: 'נייר בריסטול עבה', category: 'חומר', modifier: 0.85, description: 'יציב יותר אך כבד יותר', conflictGroup: 'material' },
  { id: 'paper_newspaper', label: 'נייר עיתון דק', category: 'חומר', modifier: 1.1, description: 'קל מאוד, מושפע בקלות מרוח', conflictGroup: 'material' },
  { id: 'paper_cardboard', label: 'קרטון ביצוע', category: 'חומר', modifier: 0.7, description: 'כבד מאוד, דורש דחף חזק', conflictGroup: 'material' },
  { id: 'paper_baking', label: 'נייר אפייה חלק', category: 'חומר', modifier: 1.05, description: 'חיכוך אוויר נמוך במיוחד', conflictGroup: 'material' },
  { id: 'paper_foil', label: 'נייר אלומיניום', category: 'חומר', modifier: 0.9, description: 'מתעקם בקלות, אווירודינמיקה משתנה', conflictGroup: 'material' },
  
  // מזג אוויר
  { id: 'wind_tail_light', label: 'רוח גב קלילה', category: 'מזג אוויר', modifier: 1.2, description: 'דחיפה עדינה קדימה', conflictGroup: 'wind' },
  { id: 'wind_tail_strong', label: 'רוח גב חזקה', category: 'מזג אוויר', modifier: 1.5, description: 'תוספת מרחק משמעותית', conflictGroup: 'wind' },
  { id: 'wind_head_light', label: 'רוח נגדית מתונה', category: 'מזג אוויר', modifier: 0.8, description: 'התנגדות קלה', conflictGroup: 'wind' },
  { id: 'wind_head_storm', label: 'סערת רוח נגדית', category: 'מזג אוויר', modifier: 0.5, description: 'עוצרת את הרקטה באוויר', conflictGroup: 'wind' },
  { id: 'weather_humid', label: 'לחות גבוהה (90%)', category: 'מזג אוויר', modifier: 0.95, description: 'אוויר כבד וצמיגי יותר', conflictGroup: 'humidity' },
  { id: 'weather_dry', label: 'אוויר מדברי יבש', category: 'מזג אוויר', modifier: 1.02, description: 'התנגדות אוויר נמוכה מעט', conflictGroup: 'humidity' },
  { id: 'weather_hot', label: 'יום חם (שרב)', category: 'מזג אוויר', modifier: 1.05, description: 'אוויר דליל יותר, פחות גרר' },
  { id: 'weather_rain_light', label: 'גשם קל', category: 'מזג אוויר', modifier: 0.9, description: 'רטיבות קלה המכבידה מעט על הנייר', conflictGroup: 'humidity' },
  { id: 'weather_rain', label: 'גשם שוטף', category: 'מזג אוויר', modifier: 0.75, description: 'הנייר נרטב, נהיה כבד ומאבד צורה', conflictGroup: 'humidity' },
  { id: 'weather_snow_light', label: 'שלג קל', category: 'מזג אוויר', modifier: 0.85, description: 'פתיתים בודדים, השפעה מועטה על המשקל', conflictGroup: 'humidity' },
  { id: 'weather_snow', label: 'שלג כבד', category: 'מזג אוויר', modifier: 0.7, description: 'פתיתי שלג נערמים על הכנפיים ומוסיפים משקל', conflictGroup: 'humidity' },
  { id: 'weather_mixed', label: 'גשם מעורב עם שלג', category: 'מזג אוויר', modifier: 0.65, description: 'שילוב של רטיבות ומשקל שנערם', conflictGroup: 'humidity' },
  { id: 'weather_hail', label: 'ברד', category: 'מזג אוויר', modifier: 0.4, description: 'פגיעות פיזיות בסיבי הנייר המעכבות את הטיסה', conflictGroup: 'humidity' },
  
  // תוספות
  { id: 'add_clip', label: 'משקולת מהדק בחרטום', category: 'תוספות', modifier: 0.9, description: 'משפר יציבות אך מוסיף משקל' },
  { id: 'add_ribbon', label: 'זנב סרט דקורטיבי', category: 'תוספות', modifier: 0.8, description: 'יוצר גרר רב מאחור' },
  { id: 'add_tape', label: 'ציפוי סלוטייפ חלק', category: 'תוספות', modifier: 1.08, description: 'מפחית חיכוך על פני הגוף' },
  { id: 'add_holes', label: 'חורי אוורור בגוף', category: 'תוספות', modifier: 0.75, description: 'פוגע בלחץ האוויר הפנימי' },
  { id: 'add_engine', label: 'מנוע סילון דמיוני', category: 'תוספות', modifier: 2.5, description: 'שיגור עוצמתי במיוחד' },
  
  // יצירתי
  { id: 'creative_moon', label: 'שיגור על הירח', category: 'יצירתי', modifier: 4.0, description: 'כבידה נמוכה, אין התנגדות אוויר', conflictGroup: 'extreme_env' },
  { id: 'creative_underwater', label: 'שיגור מתחת למים', category: 'יצירתי', modifier: 0.1, description: 'התנגדות מים עצומה', conflictGroup: 'extreme_env' },
  { id: 'creative_sandstorm', label: 'בתוך סופת חול', category: 'יצירתי', modifier: 0.6, description: 'חיכוך חלקיקים גבוה', conflictGroup: 'humidity' },
  { id: 'creative_vacuum', label: 'שיגור בוואקום', category: 'יצירתי', modifier: 1.5, description: 'אין גרר, אך גם אין עילוי', conflictGroup: 'extreme_env' },
];
