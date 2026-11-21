include "zmvinterface.gs"
include "zmvsignalinterface.gs"
include "zmvextensionautonumber.gs"
include "zmvextensionusefrqs.gs"

static class ZmvExtensionType
{
	public define int AutoNumber = 0;
	public define int UseFrqs    = 1;
	public define int UseMain    = 2;
	public define int UseShunt   = 3;
	public define int UseTurn    = 4;
	public define int UseTurnF   = 5;
	public define int MAX        = 6;
};

class ZmvExtensionInterface
{
	//#region Fields ==================================================================================================
	bool m_bDebug;
    ZmvInterface m_interace;
	//#region Fields
	//#region Print ===================================================================================================
	string GetDebugPref() { return ""; }

	void Print(string method, string s)
	{
		m_interace.Print(GetDebugPref() + method, s);
	}
	//#endregion Print
	//#region Editor ==================================================================================================
	public string GetContentForEditor(StringTable ST) { return ""; }
	public string GetPropertyType(string id) { return ""; }
    public string GetPropertyName(StringTable ST, string id)  { return ""; }
	public string GetPropertyValue(string id)  { return ""; }
 	public bool LinkPropertyValue(string id) {  return false; }
	public bool SetPropertyValue(string id, int val) { return false; }
	public void SetPropagatedPropertiesInEditor(Soup soup, Soup savedProps, string par, bool all) {}
	public void RestorePropertiesInEditor(Soup savedProperties) {}
	//#endregion Editor
	//#region Properties ==============================================================================================
	public void GetProperties(Soup db) {}
	public void SetProperties(Soup db) {}
	//#endregion Properties
	//#region Init ====================================================================================================
    public void Init(ZmvInterface interface) 
	{
		m_interace = interface;
		m_bDebug = interface.IsDebug();
	}
	//#endregion Init
};

static class ZmvExtesionFactory
{
	public ZmvExtensionInterface GetInstance(int/*ZmvExtensionType*/ type, ZmvInterface interface)
	{
		ZmvExtensionInterface ext;
		switch (type)
		{
			case ZmvExtensionType.AutoNumber: 
				ext = new ZmvExtensionAutonumber();
				break;
			case ZmvExtensionType.UseFrqs: 
				ext = new ZmvExtensionUseFrqs();
				break;
			default:
				interface.GetSignal().Exception("ZmvExtesionFactory::incorrect type="+type);
		}
		
		ext.Init(interface);
		return ext;
	}
};

