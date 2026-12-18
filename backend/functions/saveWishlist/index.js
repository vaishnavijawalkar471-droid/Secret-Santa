import {db} from '../../shared/db.js';
import{bodyOf,userIdOf,handlerWrapper}from'../../shared/http.js';
export const handler=handlerWrapper(async event=>{const userId=userIdOf(event),b=bodyOf(event);
    const eventId=event.pathParameters?.eventId||b.eventId;
    if(typeof eventId!=='string'||!eventId.trim()||!Array.isArray(b.items))throw new Error('eventId and items[] are required.');
    if(event.pathParameters?.eventId&&b.eventId&&event.pathParameters.eventId!==b.eventId)throw new Error('Path eventId must match body eventId.');
    if(b.items.some(x=>!x||typeof x.title!=='string'||!x.title.trim()))throw new Error('Every wishlist item needs a title.');
    const eventRecord=await db.get({PK:`EVENT#${eventId}`,SK:'META'});
    if(!eventRecord.Item)throw new Error('Event not found.');
    const participant=await db.get({PK:`EVENT#${eventId}`,SK:`PARTICIPANT#${userId}`});
    if(!participant.Item)throw new Error('Forbidden: participant only.');
    await db.put({PK:`EVENT#${eventId}`,SK:`WISHLIST#${userId}`,
    userId,
    items:b.items,updatedAt:new Date().toISOString()});
    return{saved:true,count:b.items.length};});
