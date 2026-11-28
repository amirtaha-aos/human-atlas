using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using UnityEngine;

namespace HumanAtlas {
 public sealed class BrainClassroom:MonoBehaviour {
  [Serializable]sealed class Packet {public string type,client;public int v,revision,id;public int[] ids;}
  public string code="",status="Class not started",mode="part";public bool active,student,blank;
  public int studentCount;public Action changed;public BrainSpecimen model;
  BrainClassRelay relay;float heartbeat,lastReceived,clock;int revision,lastRevision=-1;string previous=null;readonly string client=BrainClassRelay.RandomHex(12);readonly Dictionary<string,float> students=new Dictionary<string,float>();
  public static string FormatCode(string value)=>string.Join("-",Enumerable.Range(0,4).Select(i=>value.Substring(i*4,4)));
  public void StartTeacher(BrainSpecimen specimen){Stop();model=specimen;student=false;active=true;Application.runInBackground=true;code=BrainClassRelay.RandomHex(8).ToUpperInvariant();status="Connecting to class relay…";relay=new BrainClassRelay(code);previous=null;heartbeat=0;Notify();}
  public void JoinClass(string value){Stop();var normalized=BrainClassRelay.Normalize(value);if(normalized==null){status="Invalid class code";Notify();return;}var app=GetComponent<QuestAtlas>();model=app.model;student=true;active=true;code=normalized;lastRevision=-1;lastReceived=Time.realtimeSinceStartup;model.RestoreAll();model.selected=-1;model.opacity=1;model.scope=new HashSet<int>();app.PresentClassSelection(Array.Empty<int>());model.Apply();status="Connecting; waiting for instructor…";relay=new BrainClassRelay(code);heartbeat=0;Notify();}
  public void LeaveClass(){Stop();}
  public void SetBlank(bool value){blank=value;previous=null;heartbeat=0;}
  static async Task CloseTeacher(BrainClassRelay old,string blankPacket){try{await old.Send(blankPacket);}finally{old.Dispose();}}
  public void Stop(){var old=relay;relay=null;if(old!=null&&!student&&old.ready)_ =CloseTeacher(old,Selection(Array.Empty<int>(),++revision));else old?.Dispose();if(!student)Application.runInBackground=false;active=false;studentCount=0;students.Clear();status="Class stopped";Notify();}
  public static string Selection(int[] ids,int revision)=>"{\"type\":\"brain-selection\",\"v\":1,\"id\":null,\"ids\":["+string.Join(",",ids)+"],\"revision\":"+revision+"}";
  public static bool TrySelection(string json,out int[] ids,out int revision){
   ids=null;revision=-1;Packet p;try{p=JsonUtility.FromJson<Packet>(json);}catch{return false;}if(p==null||p.type!="brain-selection"||p.v!=1||p.revision<0)return false;
   if(p.ids!=null){if(!Regex.IsMatch(json,"\"id\"\\s*:\\s*null"))return false;var raw=Regex.Match(json,"\"ids\"\\s*:\\s*\\[([0-9,\\s-]*)\\]");if(!raw.Success)return false;var tokens=raw.Groups[1].Value.Split(new[]{','},StringSplitOptions.RemoveEmptyEntries);if(tokens.Length!=p.ids.Length||tokens.Any(t=>!int.TryParse(t.Trim(),out _)))return false;ids=p.ids;}
   else if(Regex.IsMatch(json,"\"id\"\\s*:\\s*null"))ids=Array.Empty<int>();
   else {var match=Regex.Match(json,"\"id\"\\s*:\\s*(-?[0-9]+)\\s*[,}]");if(!match.Success||!int.TryParse(match.Groups[1].Value,out var id))return false;ids=new[]{id};}
   if(ids.Length>437||ids.Any(i=>i<0||i>=437)||ids.Distinct().Count()!=ids.Length)return false;revision=p.revision;return true;
  }
  int[] Published(){if(blank)return Array.Empty<int>();if(mode=="part")return model.selected<0?Array.Empty<int>():new[]{model.selected};if(mode=="whole")return model.catalog.nodes.Where(r=>new[]{"cortex","deep_grey","diencephalon","brainstem","cerebellum","white_matter","ventricles"}.Contains(r.category)).Select(r=>r.id).OrderBy(i=>i).ToArray();return model.parts.Values.Where(p=>p.gameObject.activeSelf&&(model.opacity>.5f||p.record.category!="cortex")).Select(p=>p.record.id).OrderBy(i=>i).ToArray();}
  string reported="";
  void Notify(){if(reported!=status){reported=status;changed?.Invoke();}}
  void Update(){
   if(!active||model==null||relay==null)return;clock=Time.realtimeSinceStartup;
   while(relay.messages.TryDequeue(out var json)){
    if(student){if(!TrySelection(json,out var ids,out var incoming)||incoming<lastRevision)continue;lastReceived=clock;if(incoming==lastRevision&&model.scope!=null&&model.scope.SetEquals(ids))continue;lastRevision=incoming;model.RestoreAll();model.isolate=false;model.colored=false;model.opacity=1;model.scope=ids.ToHashSet();if(ids.Length==1)model.selected=ids[0];else if(!ids.Contains(model.selected))model.selected=-1;model.Apply();GetComponent<QuestAtlas>()?.PresentClassSelection(ids);status=ids.Length==0?"Instructor blanked the specimen":"Following instructor · "+ids.Length+" structures";Notify();}
    else {try{var p=JsonUtility.FromJson<Packet>(json);if(p.type=="hello"&&Regex.IsMatch(p.client??"","^[a-f0-9]{24}$")){students[p.client]=clock;heartbeat=0;}}catch{}}
   }
   if(student&&(clock-lastReceived>25||(!relay.ready&&relay.failure!=""))){if(model.parts.Values.Any(p=>p.gameObject.activeSelf)){model.scope=new HashSet<int>();model.selected=-1;model.Apply();GetComponent<QuestAtlas>()?.PresentClassSelection(Array.Empty<int>());}status="Connection lost; shared specimen hidden";Notify();}
   if(!student){foreach(var key in students.Where(p=>clock-p.Value>30).Select(p=>p.Key).ToArray())students.Remove(key);studentCount=students.Count;var ids=Published();string signature=string.Join(",",ids);if(signature!=previous){previous=signature;revision++;heartbeat=0;}if(relay.ready&&clock>=heartbeat){_ =relay.Send(Selection(ids,revision));heartbeat=clock+10;status="Class ready · "+studentCount+" headset(s) · "+ids.Length+" structures";Notify();}}
   else if(relay.ready&&clock>=heartbeat){_ =relay.Send("{\"type\":\"hello\",\"client\":\""+client+"\"}");heartbeat=clock+10;}
   if(relay.failure!=""&&!student){status="Class relay unavailable. Check the internet and restart the class.";Notify();}
  }
  void OnApplicationPause(bool paused){if(paused&&active&&student){model.scope=new HashSet<int>();model.Apply();lastReceived=-100;}}
  void OnDestroy(){Stop();}
 }
}
