include "zmv_interface.gs"
include "zmvSignalInterface.gs"
include "zmv_extension_usemain.gs"
include "zmv_extension_useshunt.gs"
include "zmv_extension_useturn.gs"
include "zmv_extension_useyf.gs"
include "zmv_extension_useww.gs"
include "zmv_extension_autonumber.gs"
include "zmv_extension_usefrqs.gs"
include "zmv_extension_ry.gs"

// Indexes in the library extensions array.
// The array is processed in this order, so the order is also the order of the content in the Properties Editor.
// Frequencies must be after all "Use" extensions: it uses the "Use" values to calculate max free blocks.
static class ZmvExtensionType
{
	public define int RY        = -1;	//RY - used from another Extension
	public define int UseMain    = 0;	//G, YG, Y, RY: main routes
	public define int UseTurn    = 1;	//YfY, YY: turn routes
	public define int UseShunt   = 2;	//W: shunt routes
	public define int UseWW      = 3;	//WW: double white
	public define int UseYf      = 4;	//Yf: blinking Y
	public define int UseFrqs    = 5;	//ALS frequencies
	public define int AutoNumber = 6;	//auto-numbering of signals
	
	public define int MAX        = 8;
};

class ZmvExtensionInterface
{
	//#region Fields ==================================================================================================
	bool m_bDebug;
    ZmvInterface m_interface;
	//#region Fields
	//#region Print ===================================================================================================
	string GetDebugPref() { return ""; }

	void Print(string method, string s)
	{
		m_interface.Print(GetDebugPref() + method, s);
	}

	void Exception(string s)
	{
		ZmvSignalInterface signal = m_interface.GetSignal();
		signal.Exception(GetDebugPref() + "::" + signal.GetName() + s);
	}

	public void SetDebug(bool debug) { m_bDebug = debug; }
	//#endregion Print
	//#region Editor ==================================================================================================
	public string GetContentForEditor(StringTable ST) { return ""; }
	public string GetUseSignalsContentForEditor(StringTable ST, string allPref) { return ""; }
	public string GetUseOnlyManualSignalsContentForEditor(StringTable ST) { return ""; }
	public string GetOptionalContentForEditor(StringTable ST) { return ""; }
	public string GetPropertyType(string id) { return ""; }
    public string GetPropertyName(StringTable ST, string id)  { return ""; }
	public string GetPropertyValue(string id)  { return ""; }
 	public bool LinkPropertyValue(string id) {  return false; }
	public bool SetPropertyValue(string id, int val) { return false; }
	public int  GetLensesStateByPropId(string id) { return -1; }	//manual lenses state link id -> ZmvSignalType, -1: not found
	public void OnAutoblockPropChanged(bool autoblock) {}
	public void SetPropagatedPropertiesInEditor(Soup soup, Soup savedProps, string par, bool all) {}
	public void RestorePropertiesInEditor(Soup savedProps) {}
	//#endregion Editor
	//#region Lenses state ===========================================================================================
	// Free blocks needed for the state, -1: the state doesn't belong to the extension
	public int GetFreeBlocksToUse(int/*ZmvSignalType*/ state) { return -1; }

	// Max of the given value and all the "Use" values of the extension
	public int FixMaxFreeBlocks(int max) { return max; }

	// The state which should be shown by the free blocks count, -1: none of the extension states.
	// It is called for the extensions of the current route type only.
	public int GetLensesStateByFreeBlocks(int freeBlocks) { return -1; }

	// Speed limit of the state, -1: the state doesn't belong to the extension
	public int GetSpeedLimit(int/*ZmvSignalType*/ state, int freeBlocks) { return -1; }

	// Signal color (Signal.GREEN, Signal.YELLOW) of the state, -1: the state doesn't belong to the extension
	public int GetSignalState(int/*ZmvSignalType*/ state) { return -1; }

	// The state should be shown in the autoblock mode (by properties)
	public bool ShowInAutoblock(int/*ZmvSignalType*/ state) { return false; }

	// Current state name, "": the state doesn't belong to the extension
	public string GetStateDisplayValue(StringTable ST, int/*ZmvSignalType*/ state) { return ""; }
	//#endregion Lenses state
	//#region Lenses state helpers ================================================================================================
	bool IsEnough(int freeBlocksToUse, int freeBlocks)
	{
		return freeBlocksToUse > 0 and freeBlocks >= freeBlocksToUse;
	}

	// The row of the "Use" value in the Properties Editor
	string GetUseRowHTML(StringTable ST, string allPref, string strId, string nameId, int/*ZmvSignalType*/ state, int count, string propId)
	{
		string name = ST.GetString(strId);
		bool active = m_interface.IsManualLensesStateActive(state);
		string value = (string)count;
		return m_interface.GetUseSignalPropertyHTML(/*name=*/name, /*nameId=*/nameId, /*isActive=*/active, /*value=*/value, /*valueId=*/propId, /*allPref=*/allPref);
	}

	string GetCountPropertyName(StringTable ST)
	{
		int max = m_interface.MAX_FREE_BLOCKS;
		return ST.GetString2(/*id=*/"param-enter-num", /*min=*/0, /*max=*/max);
	}
	//#endregion Lenses state helpers
	//#region Properties ==============================================================================================
	public void GetProperties(Soup db) {}
	public void SetProperties(Soup db) {}
	//#endregion Properties
	//#region Init ====================================================================================================
	// Registers lenses types of the extension. Called after the base lenses types are registered.
	public void InitLenses(Soup config, Soup[] effects) {}

    public void Init(ZmvInterface interface)
	{
		m_interface = interface;
		m_bDebug = interface.IsDebug();
	}
	//#endregion Init
};

// Creates the set of extensions for each signal type.
// The result is the array indexed by ZmvExtensionType, unused items are null.
static class ZmvExtesionFactory
{
	public ZmvExtensionInterface GetInstance(int/*ZmvExtensionType*/ type, ZmvInterface interface)
	{
		ZmvExtensionInterface ext;
		switch (type)
		{
			case ZmvExtensionType.RY:
				ext = new ZmvExtensionRY();
				break;
			case ZmvExtensionType.UseMain:
				ext = new ZmvExtensionUseMain();
				break;
			case ZmvExtensionType.UseShunt:
				ext = new ZmvExtensionUseShunt();
				break;
			case ZmvExtensionType.UseTurn:
				ext = new ZmvExtensionUseTurn();
				break;
			case ZmvExtensionType.UseYf:
				ext = new ZmvExtensionUseYf();
				break;
			case ZmvExtensionType.UseWW:
				ext = new ZmvExtensionUseWW();
				break;
			case ZmvExtensionType.UseFrqs:
				ext = new ZmvExtensionUseFrqs();
				break;
			case ZmvExtensionType.AutoNumber:
				ext = new ZmvExtensionAutonumber();
				break;
			default:
				interface.GetSignal().Exception("ZmvExtesionFactory::incorrect type="+type);
		}

		ext.Init(interface);
		return ext;
	}

	//RY signal type
	public ZmvExtensionInterface CreateRY(ZmvInterface interface, bool bSemiAutoType, bool bSemiAutoCurOnly)
	{
		ZmvExtensionInterface extRY = GetInstance(/*type=*/ZmvExtensionType.RY, /*interface=*/interface);
		(cast<ZmvExtensionRY>(extRY)).Configure(/*bSemiAutoType=*/bSemiAutoType, /*bSemiAutoCurOnly=*/bSemiAutoCurOnly);
		return extRY;
	}

	// Main routes: G (+ RY, Y, YG)
	void addMain(ZmvExtensionInterface[] set, ZmvInterface interface, bool bSemiAutoType, ZmvExtensionInterface extRY)
	{
		set[ZmvExtensionType.UseMain] = GetInstance(/*type=*/ZmvExtensionType.UseMain, /*interface=*/interface);
		(cast<ZmvExtensionUseMain>(set[ZmvExtensionType.UseMain])).Configure(/*bSemiAutoType=*/bSemiAutoType,/*extRY=*/extRY);
	}

	// Shunt route: W
	void addShunt(ZmvExtensionInterface[] set, ZmvInterface interface, bool useArsW, ZmvExtensionInterface extRY)
	{
		set[ZmvExtensionType.UseShunt] = GetInstance(/*type=*/ZmvExtensionType.UseShunt, /*interface=*/interface);
		(cast<ZmvExtensionUseShunt>(set[ZmvExtensionType.UseShunt])).Configure(/*useArsW=*/useArsW,/*extRY=*/extRY);
	}

	// Turn routes: YfY and YY
	void addTurn(ZmvExtensionInterface[] set, ZmvInterface interface, ZmvExtensionInterface extRY)
	{
		set[ZmvExtensionType.UseTurn] = GetInstance(/*type=*/ZmvExtensionType.UseTurn, /*interface=*/interface);
		(cast<ZmvExtensionUseTurn>(set[ZmvExtensionType.UseTurn])).Configure(/*extRY=*/extRY);
	}

	// Blinking Y: Yf
	void addYf(ZmvExtensionInterface[] set, ZmvInterface interface)
	{
		set[ZmvExtensionType.UseYf] = GetInstance(/*type=*/ZmvExtensionType.UseYf, /*interface=*/interface);
	}

	// Double white: WW
	void addWW(ZmvExtensionInterface[] set, ZmvInterface interface)
	{
		set[ZmvExtensionType.UseWW] = GetInstance(/*type=*/ZmvExtensionType.UseWW, /*interface=*/interface);
	}

	void addFrqs(ZmvExtensionInterface[] set, ZmvInterface interface, bool onlyFr40)
	{
		set[ZmvExtensionType.UseFrqs] = GetInstance(/*type=*/ZmvExtensionType.UseFrqs, /*interface=*/interface);
		(cast<ZmvExtensionUseFrqs>(set[ZmvExtensionType.UseFrqs])).Configure(onlyFr40);
	}

	public ZmvExtensionInterface[] CreateSet(string signalType, ZmvInterface interface, Soup options)
	{
		ZmvExtensionInterface[] set = new ZmvExtensionInterface[ZmvExtensionType.MAX];
		bool depo = options.GetNamedTagAsBool("depo", false);

		if (signalType == "GR")
		{
			addMain(/*set=*/set, /*interface=*/interface, /*bSemiAutoType=*/false, /*extRY=*/null);
			addFrqs(/*set=*/set, /*interface=*/interface, /*onlyFr40=*/false);
		}
		else if (signalType == "YGR")
		{
			ZmvExtensionInterface extRY = CreateRY(/*interface=*/interface, /*bSemiAutoType=*/interface.IsSemiautomat(), /*bSemiAutoCurOnly=*/false);
			addMain(/*set=*/set, /*interface=*/interface, /*bSemiAutoType=*/false, /*extRY=*/extRY);
			addFrqs(/*set=*/set, /*interface=*/interface, /*onlyFr40=*/false);
		}
		else if (signalType == "WYGYR")
		{
			bool bW = interface.IsLenseInConfig(/*lense=*/ZmvLenseType.scW);
			bool bG = interface.IsLenseInConfig(/*lense=*/ZmvLenseType.scG);
			ZmvExtensionInterface extRY = CreateRY(/*interface=*/interface, /*bSemiAutoType=*/true, /*bSemiAutoCurOnly=*/false);
			if (bG) addMain( /*set=*/set, /*interface=*/interface, /*bSemiAutoType=*/true, /*extRY=*/extRY);
			if (bW) addShunt(/*set=*/set, /*interface=*/interface, /*useArsW=*/true, /*extRY=*/extRY);
			addTurn( /*set=*/set, /*interface=*/interface, /*extRY=*/extRY);
			addFrqs( /*set=*/set, /*interface=*/interface, /*onlyFr40=*/false);
		}
		else if (signalType == "YWYR")
		{
			bool bW = interface.IsLenseInConfig(/*lense=*/ZmvLenseType.scW);
			ZmvExtensionInterface extRY = CreateRY(/*interface=*/interface, /*bSemiAutoType=*/true, /*bSemiAutoCurOnly=*/false);
			if (bW)	addShunt(/*set=*/set, /*interface=*/interface, /*useArsW=*/true, /*extRY=*/extRY);
			addTurn( /*set=*/set, /*interface=*/interface, /*extRY=*/extRY);
			addFrqs( /*set=*/set, /*interface=*/interface, /*onlyFr40=*/false);
		}
		else if (signalType == "YGYR")	
		{
			ZmvExtensionInterface extRY = CreateRY(/*interface=*/interface, /*bSemiAutoType=*/true, /*bSemiAutoCurOnly=*/false);
			addMain(/*set=*/set, /*interface=*/interface, /*bSemiAutoType=*/true, /*extRY=*/extRY);
			addTurn(/*set=*/set, /*interface=*/interface, /*extRY=*/extRY);
			addFrqs(/*set=*/set, /*interface=*/interface, /*onlyFr40=*/false);
		}
		else if (signalType == "WYGR")
		{
			ZmvExtensionInterface extRY = CreateRY(/*interface=*/interface, /*bSemiAutoType=*/true, /*bSemiAutoCurOnly=*/false);
			addMain( /*set=*/set, /*interface=*/interface, /*bSemiAutoType=*/true, /*extRY=*/extRY);
			addShunt(/*set=*/set, /*interface=*/interface, /*useArsW=*/true, /*extRY=*/extRY);
			addFrqs( /*set=*/set, /*interface=*/interface, /*onlyFr40=*/false);
		}
		else if (signalType == "WR")
		{
			if (depo)
			{
				addShunt(/*set=*/set, /*interface=*/interface, /*useArsW=*/false, /*extRY=*/null);
			}
			else
			{
				ZmvExtensionInterface extRY = CreateRY(/*interface=*/interface, /*bSemiAutoType=*/true, /*bSemiAutoCurOnly=*/true);
				addShunt(/*set=*/set, /*interface=*/interface, /*useArsW=*/false, /*extRY=*/extRY);
				addFrqs(/*set=*/set, /*interface=*/interface, /*onlyFr40=*/true);
			}
		}
		else if (signalType == "WRW")
		{
			addShunt(/*set=*/set, /*interface=*/interface, /*useArsW=*/false, /*extRY=*/null);
			addWW(/*set=*/set, /*interface=*/interface);
		}
		else if (signalType == "YR_DEPO")
		{
			addYf(/*set=*/set, /*interface=*/interface);
		}
		//OP, RW, DOP: no extensions
		return set;
	}
};
