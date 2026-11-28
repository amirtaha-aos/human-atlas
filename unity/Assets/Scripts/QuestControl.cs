using System;
using UnityEngine;
using UnityEngine.UI;
namespace HumanAtlas {
 public sealed class QuestControl:MonoBehaviour {
  public Action action;public Image surface;
  public void Hover(bool active){if(surface)surface.color=active?new Color(.28f,.38f,.25f):new Color(.12f,.19f,.15f);}
 }
}
