include "zmv_extension_interface.gs"

// Shunt signal W.
// Marker mode (WYGYR signals): W is used on the Maneuver route only, can be shown in autoblock mode (by properties).
// Not Marker mode (WR signals): W is the main open state, RY (R+Y) is available for the Semiauto mode.
class ZmvExtensionUseShunt isclass ZmvExtensionInterface
{
	//#region Fields =================================================================================================
	ZmvExtensionInterface m_extRY;

	bool m_bShowUseArsW;//show in Editor UseArsW
	bool m_bUseArsW;	//show W lense in autoblock mode
	int  m_nUseW = 1;	//free blocks needed
	//#endregion Fields
	//#region Print ==================================================================================================
	string GetDebugPref() { return "ExtUseShunt::"; }
	//#endregion Print
	//#region API ====================================================================================================
	public void Configure(bool useArsW, ZmvExtensionInterface extRY)
	{
		m_bShowUseArsW = useArsW;
		m_extRY = extRY;
	}

	public int GetFreeBlocksToUse(int state)
	{
		if (state == ZmvSignalType.W) return m_nUseW;
		return -1;
	}

	public int FixMaxFreeBlocks(int max)
	{
		if (max < m_nUseW) max = m_nUseW;
		return max;
	}

	// W: Shunt route
	public int GetLensesStateByFreeBlocks(int freeBlocks)
	{
		if (IsEnough(/*freeBlocksToUse=*/m_nUseW, /*freeBlocks=*/freeBlocks)) return ZmvSignalType.W;
		return -1;
	}

	public int GetSpeedLimit(int state, int freeBlocks)
	{
		if (state == ZmvSignalType.W) return 40;
		if (m_extRY) return m_extRY.GetSpeedLimit(state, freeBlocks);
		return -1;
	}

	public int GetSignalState(int state)
	{
		if (state == ZmvSignalType.W) return m_interface.GetSignal().YELLOW;
		if (m_extRY) return m_extRY.GetSignalState(state);
		return -1;
	}

	public bool ShowInAutoblock(int state)
	{
		return m_bShowUseArsW and m_bUseArsW and state == ZmvSignalType.W;
	}

	public string GetStateDisplayValue(StringTable ST, int state)
	{
		if (state == ZmvSignalType.W) return ST.GetString("signal-state-w");
		if (m_extRY) return m_extRY.GetStateDisplayValue(ST, state);
		return "";
	}
	//#endregion API
	//#region Editor =================================================================================================
	public string GetUseSignalsContentForEditor(StringTable ST, string allPref)
	{
		string res = "";
		if (m_bShowUseArsW and !m_interface.IsAutoblockCurrent())
		{
			string autoW;
			if (m_bUseArsW) autoW = ST.GetString("signal-mode-on");
			else            autoW = ST.GetString("signal-mode-off");
			string title = ST.GetString("use-auto-w");
			res = m_interface.GetPropertyHTML(/*name=*/title, /*value=*/autoW, /*valueId=*/"autoW", /*allPref=*/allPref);
		}

		return res + GetUseRowHTML(ST,/*allPref=*/allPref, /*strId=*/"signal-use-w", /*nameId=*/"nameW", /*state=*/ZmvSignalType.W, /*count=*/m_nUseW, /*propId=*/"useW");
	}
	
	public string GetUseOnlyManualSignalsContentForEditor(StringTable ST)
	{
		if (m_extRY) return m_extRY.GetUseOnlyManualSignalsContentForEditor(ST);
		return "";
	}

	public int GetLensesStateByPropId(string id)
	{
		if (id == "nameW")  return ZmvSignalType.W;
		if (id == "nameRY") return ZmvSignalType.RY;
		return -1;
	}

	public string GetPropertyType(string id)
	{
		if (id == "useW") return "int";
		return "";
	}

	public string GetPropertyName(StringTable ST, string id)
	{
		if (id == "useW") return GetCountPropertyName(ST);
		return "";
	}

	public string GetPropertyValue(string id)
	{
		if (id == "useW") return (string)m_nUseW;
		return "";
	}

	public bool SetPropertyValue(string id, int val)
	{
		if (id != "useW") return false;
		if (m_bDebug) Print("SetPropertyValue(int)","id="+id+", val="+val);
		m_nUseW = val;
		return true;
	}

	public bool LinkPropertyValue(string id)
	{
		if (id == "autoW")
		{
			m_bUseArsW = !m_bUseArsW;
			return true;
		}
		return false;
	}

	public void SetPropagatedPropertiesInEditor(Soup soup, Soup savedProps, string par, bool all)
	{
		if (all or par == "useW")
		{
			savedProps.SetNamedTag("n-use-w", m_nUseW);
			m_nUseW = soup.GetNamedTagAsInt("n-use-w");
		}
		if (m_bShowUseArsW and (all or par == "autoW"))
		{
			savedProps.SetNamedTag("use-ars-w", m_bUseArsW);
			m_bUseArsW = soup.GetNamedTagAsBool("use-ars-w");
		}
	}

	public void RestorePropertiesInEditor(Soup savedProps)
	{
		if (savedProps.GetIndexForNamedTag("n-use-w") >= 0) m_nUseW = savedProps.GetNamedTagAsInt("n-use-w");
		if (m_bShowUseArsW and savedProps.GetIndexForNamedTag("use-ars-w") >= 0)
			m_bUseArsW = savedProps.GetNamedTagAsBool("use-ars-w");
	}
	//#endregion Editor
	//#region Properties =============================================================================================
	public void GetProperties(Soup db)
	{
		db.SetNamedTag("n-use-w", m_nUseW);
		if (m_bShowUseArsW) db.SetNamedTag("use-ars-w", m_bUseArsW);
	}

	public void SetProperties(Soup db)
	{
		int useW = db.GetNamedTagAsInt("n-use-w", m_nUseW);
		m_interface.CheckCancelOnChange(useW != m_nUseW);
		m_nUseW = useW;
		if (m_bShowUseArsW) m_bUseArsW = db.GetNamedTagAsBool("use-ars-w", false);
	}
	//#endregion Properties
	//#region Init ===================================================================================================
	public void InitLenses(Soup config, Soup[] effects)
	{
		bool bW = m_interface.IsLenseInConfig(/*effects=*/effects, /*lense=*/ZmvLenseType.scW);
		if (!bW)
		{
			ZmvSignalInterface signal = m_interface.GetSignal();
			signal.Exception("Shunt "+signal.GetName()+" doesn't contain Wight lense");
		}		
		//Add ZmvSignalType.W signal type
		ZmvLensesData lenseCur = new ZmvLensesData();
		lenseCur.AddLense(ZmvLenseType.scW);
		m_interface.AddSignalType(/*signalType=*/ZmvSignalType.W, /*data=*/lenseCur);

		bool bR = m_interface.IsLenseInConfig(/*effects=*/effects, /*lense=*/ZmvLenseType.scR),
			 bY = m_interface.IsLenseInConfig(/*effects=*/effects, /*lense=*/ZmvLenseType.scY);
		if (bR and bY and m_extRY) 
			m_extRY.InitLenses(config, effects);		
	}
	//#endregion Init
};
