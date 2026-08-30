import { y2018, y2019, y2020, y2021, y2022, y2023, y2024, y2025, y2026, y2027 } from '@hyunbinseo/holidays-kr/all';

const presets={2018:y2018,2019:y2019,2020:y2020,2021:y2021,2022:y2022,2023:y2023,2024:y2024,2025:y2025,2026:y2026,2027:y2027};
const dateKey=date=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;

export const isKoreanHoliday=date=>Boolean(presets[date.getFullYear()]?.[dateKey(date)]);

export function holidayEvents(start,end){
  const result=[];
  for(let year=start.getFullYear();year<=end.getFullYear();year++){
    for(const [date,names] of Object.entries(presets[year]||{})){
      const holidayDate=new Date(`${date}T00:00:00`);
      if(holidayDate<start||holidayDate>=end)continue;
      result.push({id:`holiday:${date}`,title:names.join(' · '),start:date,allDay:true,display:'block',editable:false,startEditable:false,durationEditable:false,
        backgroundColor:'transparent',borderColor:'transparent',textColor:'#dc2626',classNames:['holiday-event'],extendedProps:{systemEvent:'holiday'}});
    }
  }
  return result;
}
