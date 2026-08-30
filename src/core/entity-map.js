export function createEntityMap(prefix,key='id'){
  const items=new Map();
  const entityKey=value=>`${prefix}-${value[key]}`;
  return{
    replace(values=[]){items.clear();values.forEach(value=>items.set(entityKey(value),value));return this;},
    upsert(value){items.set(entityKey(value),value);return value;},
    remove(valueOrId){items.delete(typeof valueOrId==='object'?entityKey(valueOrId):`${prefix}-${valueOrId}`);},
    get(id){return items.get(`${prefix}-${id}`);},
    values(){return [...items.values()];},
    filter(predicate){return [...items.values()].filter(predicate);},
    get size(){return items.size;}
  };
}
