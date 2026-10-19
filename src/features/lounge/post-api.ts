import { Platform } from 'react-native';
import type { ImagePickerAsset } from 'expo-image-picker';
import { apiRequest } from '@/features/auth/session';
import type { Day, Post, PhotoDetails } from './store';

const uploadedPhotos=new Map<string,{imageUrl:string;takenAt?:string;latitude?:number;longitude?:number;address?:string|null}>();
const selected=new Map<string,ImagePickerAsset>();
export function rememberUpload(asset:ImagePickerAsset){selected.set(asset.uri,asset)}
const visibility={'전체공개':'PUBLIC','친구공개':'FRIENDS','같이 여행간 메이트만 공개':'MEMBERS_ONLY','비공개':'PRIVATE'} as const;
type StoredPost={id:number;user_id:string;start_date:string;end_date:string;visibility:string;post_members:{user_id:string}[];post_days:{id:number;day_number:number;date:string;title:string;content:string;post_photos:{image_url:string;taken_at?:string;place_name?:string;address?:string;latitude?:number;longitude?:number;order_index:number}[]}[]};
function readPost(post:StoredPost,userId:string):Post{
 const days:Day[]=post.post_days.slice().sort((a,b)=>a.day_number-b.day_number).map(day=>{
  const photoDetails:Record<string,PhotoDetails>={};
  const photos=day.post_photos.slice().sort((a,b)=>a.order_index-b.order_index).map(photo=>{photoDetails[photo.image_url]={place:photo.place_name||'',address:photo.address||undefined,time:photo.taken_at?new Date(photo.taken_at).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',hour12:false}):'',takenAt:photo.taken_at,latitude:photo.latitude??undefined,longitude:photo.longitude??undefined};return photo.image_url;});
  let body=day.content;let format={bold:false,color:false,highlight:false,size:15,city:''};
  try{const content=JSON.parse(day.content);if(content.format==='triplounge'&&typeof content.body==='string'){body=content.body;format={...format,...content};}}catch{}
  return {...format,title:day.title,body,date:day.date,photos,photoDetails};
 });
 return {id:String(post.id),owner:post.user_id===userId?'me':post.user_id,author:post.user_id===userId?'나':'여행자',title:days[0]?.title||'여행일기',city:(days[0] as Day&{city?:string})?.city||'여행',start:Number(post.start_date.slice(-2)),end:Number(post.end_date.slice(-2)),startDate:post.start_date,endDate:post.end_date,memberIds:post.post_members.map(m=>m.user_id),mates:post.post_members.map(m=>m.user_id),visibility:Object.entries(visibility).find(([,value])=>value===post.visibility)?.[0]||'비공개',days,likes:0,liked:false,comments:[]};
}
export async function getPost(id:string,userId:string){return readPost(await apiRequest<StoredPost>(`/posts/${id}`),userId)}
export const deletePost=(id:string)=>apiRequest(`/posts/${id}`,'DELETE');
export async function savePost(draft:Post,userId:string){
 if(!draft.startDate||!draft.endDate)throw new Error('여행 날짜를 선택해 주세요.');
 const days=[];
 for(const [index,day] of draft.days.entries()){
  if(!day.title.trim()||!day.body.trim())throw new Error(`${index+1}일차의 제목과 내용을 입력해 주세요.`);
  const photos=[];
  for(const [orderIndex,ref] of day.photos.entries()){
   if(typeof ref!=='string')throw new Error('예시 사진 대신 사진첩에서 사진을 선택해 주세요.');
   let imageUrl=ref;let uploaded:{takenAt?:string;latitude?:number;longitude?:number;address?:string|null}={};
   if(uploadedPhotos.has(ref)){uploaded=uploadedPhotos.get(ref)!;imageUrl=uploadedPhotos.get(ref)!.imageUrl;}
   else if(!/^https?:\/\//.test(ref)){
    const asset=selected.get(ref);if(!asset)throw new Error('저장할 사진을 다시 선택해 주세요.');
    const form=new FormData();
    if(Platform.OS==='web'){const file=asset.file||await (await fetch(asset.uri)).blob();form.append('image',file,asset.fileName||'photo.jpg');}
    else form.append('image',{uri:asset.uri,name:asset.fileName||'photo.jpg',type:asset.mimeType||'image/jpeg'} as unknown as Blob);
    const photo=await apiRequest<{imageUrl:string;takenAt?:string;latitude?:number;longitude?:number;address?:string|null}>('/posts/images','POST',form);imageUrl=photo.imageUrl;uploaded=photo;uploadedPhotos.set(ref,photo);
   }
   const info=day.photoDetails?.[ref];
   const manual=info?.locationSource==='manual';
   const photoDate=day.date||draft.startDate;
   const recordedAt=info?.takenAt||uploaded.takenAt;
   const recordedTime=recordedAt?new Date(recordedAt).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',hour12:false}):'';
   const takenAt=info?.time&&info.time!==recordedTime&&/^\d{2}:\d{2}$/.test(info.time)?new Date(`${photoDate}T${info.time}:00`).toISOString():recordedAt;
   photos.push({imageUrl,takenAt,placeName:info?.place||undefined,address:info?.address||(manual?null:uploaded.address)||null,latitude:info?.latitude??(manual?null:uploaded.latitude)??null,longitude:info?.longitude??(manual?null:uploaded.longitude)??null,orderIndex});
  }
  days.push({dayNumber:index+1,date:day.date||new Date(Date.parse(draft.startDate)+index*86400000).toISOString().slice(0,10),title:day.title,content:JSON.stringify({format:'triplounge',body:day.body,city:draft.city,bold:day.bold,color:day.color,highlight:day.highlight,size:day.size}),photos});
 }
 const payload={startDate:draft.startDate,endDate:draft.endDate,visibility:visibility[draft.visibility as keyof typeof visibility],memberIds:draft.memberIds||[],days};
 const saved=await apiRequest<{id:number}>(draft.id?`/posts/${draft.id}`:'/posts',draft.id?'PATCH':'POST',payload);
 const post=readPost({id:saved.id,user_id:userId,start_date:payload.startDate,end_date:payload.endDate,visibility:payload.visibility,post_members:payload.memberIds.map(user_id=>({user_id})),post_days:days.map((day,index)=>({id:index,day_number:day.dayNumber,date:day.date,title:day.title,content:day.content,post_photos:day.photos.map(photo=>({image_url:photo.imageUrl,taken_at:photo.takenAt,place_name:photo.placeName,address:photo.address??undefined,latitude:photo.latitude??undefined,longitude:photo.longitude??undefined,order_index:photo.orderIndex}))}))},userId);
 for(const day of draft.days)for(const photo of day.photos)if(typeof photo==='string'){selected.delete(photo);uploadedPhotos.delete(photo);}
 return post;
}
