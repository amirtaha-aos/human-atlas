using UnityEditor;
namespace HumanAtlas.Editor {
 public sealed class ReferenceModelImport:AssetPostprocessor {
  public override uint GetVersion()=>2;
  void OnPreprocessModel(){if(!assetPath.EndsWith("Anatomy/Brain.fbx"))return;var importer=(ModelImporter)assetImporter;importer.isReadable=true;importer.importAnimation=false;importer.importBlendShapes=false;importer.materialImportMode=ModelImporterMaterialImportMode.None;importer.meshCompression=ModelImporterMeshCompression.Off;importer.importNormals=ModelImporterNormals.Import;importer.importTangents=ModelImporterTangents.None;importer.weldVertices=false;importer.optimizeMeshPolygons=false;importer.optimizeMeshVertices=false;}
 }
}
