using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;
namespace HumanAtlas {
 [Serializable] public class AnatomyRecord {public int id;public string en,fa,category,side,descriptionEn,descriptionFa,functionEn,functionFa,source;}
 [Serializable] public class AnatomyFamily {public string id,fa,en,color;public int[] ids;}
 [Serializable] public class AnatomyChapter {public string id,fa,en;public int[] ids;public AnatomyFamily[] families;}
 [Serializable] public class AnatomyCatalog {public AnatomyRecord[] nodes;public AnatomyChapter[] chapters;}
 [Serializable] public class Landmark {public int id;public float cx,cy,cz;public Vector3 Position=>new Vector3(cx,cy,cz);}
 [Serializable] public class LandmarkIndex {public Landmark[] nodes;}
 public static class BrainData {
  public static AnatomyCatalog Load()=>JsonUtility.FromJson<AnatomyCatalog>(Resources.Load<TextAsset>("Anatomy/catalog").text);
  public static string Normalize(string text)=>(text??"").ToLowerInvariant().Replace('ي','ی').Replace('ك','ک').Replace("\u200c","").Replace(" ","");
  public static bool Matches(AnatomyRecord record,string query)=>Normalize(record.en+record.fa+record.id).Contains(Normalize(query));
  public static readonly string[] Categories={"cortex","deep_grey","diencephalon","brainstem","cerebellum","white_matter","tracts","cranial_nerves","ventricles","arteries","veins_sinuses","meninges_dura"};
  public static readonly string[] CategoryFa={"قشر مغز","هسته‌های عمقی","دیانسفال","ساقهٔ مغز","مخچه","مادهٔ سفید","مسیرهای عصبی","اعصاب مغزی","بطن‌ها","سرخرگ‌ها","وریدها و سینوس‌ها","پرده‌های مغز"};
  public static readonly string[] CategoryEn={"Cerebral cortex","Deep grey nuclei","Diencephalon","Brainstem","Cerebellum","White matter","Neural tracts","Cranial nerves","Ventricles","Arteries","Veins & sinuses","Meninges"};
  public static Color TissueColor(string category){var hex=category switch {"cortex"=>"#BB9188","deep_grey"=>"#AB8984","diencephalon"=>"#C2A092","brainstem"=>"#CDB09B","cerebellum"=>"#B99686","white_matter"=>"#E0D3B7","tracts"=>"#DBCAA3","cranial_nerves"=>"#E3D1A3","ventricles"=>"#7EA7AE","arteries"=>"#9F4D48","veins_sinuses"=>"#657C90","meninges_dura"=>"#BDB5A3",_=>"#BC948B"};ColorUtility.TryParseHtmlString(hex,out var c);return c;}
 }
}
