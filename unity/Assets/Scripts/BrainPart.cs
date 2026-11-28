using UnityEngine;
namespace HumanAtlas {
 public sealed class BrainPart:MonoBehaviour {
  public AnatomyRecord record;
  public Vector3 home,slot;
  public Renderer[] surfaces;
  public bool detached,hidden;
  public Bounds localBounds;
 }
}
