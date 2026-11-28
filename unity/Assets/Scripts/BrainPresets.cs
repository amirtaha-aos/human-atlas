using System;
using System.Linq;
namespace HumanAtlas {
 public sealed class BrainPreset {
  public string id,name,note;public int[] ids;
 }
 public static class BrainPresets {
  public static BrainPreset[] Create(AnatomyCatalog data){
   BrainPreset Group(string id,string name,Func<AnatomyRecord,bool> test,string note="")=>new BrainPreset{id=id,name=name,note=note,ids=data.nodes.Where(test).Select(r=>r.id).ToArray()};
   bool Named(AnatomyRecord r,string[] names)=>names.Contains(r.en);
   return new[]{
    Group("whole","Whole reference",r=>true),
    Group("vasculature","Vasculature",r=>r.category=="arteries"||r.category=="veins_sinuses"),
    Group("willis","Circle of Willis",r=>r.category=="arteries"&&Named(r,new[]{"Anterior cerebral artery","Anterior communicating artery","Internal carotid artery","Posterior cerebral artery","Posterior communicating artery","Basilar artery"}),"Available circle vessels and inflow. Source meshes can extend beyond the ring."),
    Group("ventricles","Ventricles",r=>r.category=="ventricles"),
    Group("limbic","Limbic structures",r=>Named(r,new[]{"Hippocampus","Basolateral complex","Central nucleus","Corticomedial group","Lateral nucleus","Septal nuclei","Mamillary body","Fornix"})||r.en.IndexOf("cingulate",StringComparison.OrdinalIgnoreCase)>=0||r.en.IndexOf("parahippocamp",StringComparison.OrdinalIgnoreCase)>=0,"Available limbic parcels; the functional network has no universally fixed boundary."),
    Group("deep-grey","Deep grey",r=>r.category=="deep_grey"),
    Group("basal-ganglia","Basal ganglia",r=>Named(r,new[]{"Caudate nucleus","Putamen","Globus pallidus external","Globus pallidus internal","Nucleus accumbens","Substantia nigra","Subthalamic nucleus"})),
    Group("thalamus","Thalamic nuclei",r=>Named(r,new[]{"Anterior nuclei of thalamus","Intralaminar and lateral posterior nuclei","Lateral geniculate body","Medial geniculate body","Mediodorsal nucleus","Pulvinar","Ventral anterior nucleus","Ventral laterodorsal nucleus","Ventral lateroventral nucleus"})),
    Group("cranial-nerves","Cranial nerves",r=>r.category=="cranial_nerves"),
    Group("meninges","Meninges & dura",r=>r.category=="meninges_dura")
   };
  }
 }
}
