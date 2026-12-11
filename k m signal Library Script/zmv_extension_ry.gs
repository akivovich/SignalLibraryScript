include "zmv_extension_interface.gs"

// RY.
class ZmvExtensionRY isclass ZmvExtensionInterface
{
	//#region Fields =================================================================================================
	bool m_bSemiAutoType;
	bool m_bSemiAutoCurOnly;//using only in SemiautoCurrent mode 
	bool m_bShowUseArsRY; 	//the option is available: RY lenses and Semiauto signal
	bool m_bUseArsRY;	  	//show RY lenses in autoblock mode (option value)
	int  m_nUseRY = 1;	  	//free blocks needed
	//#endregion Fields
	//#region Print ==================================================================================================
	string GetDebugPref() { return "ExtRY::"; }
	//#endregion Print
	//#region API ====================================================================================================
	public void Configure(bool bSemiAutoType, bool bSemiAutoCurOnly)
	{
		m_bSemiAutoType = bSemiAutoType;
		m_bSemiAutoCurOnly = bSemiAutoCurOnly;
	}

	public int GetFreeBlocksToUse(int state)
	{
		if (state == ZmvSignalType.RY) return m_nUseRY;
		return -1;
	}

	public int FixMaxFreeBlocks(int max)
	{
		if (max < m_nUseRY) max = m_nUseRY;
		return max;
	}

	// Main route
	public int GetLensesStateByFreeBlocks(int freeBlocks)
	{
		if (m_bDebug) Print("GetLensesStateByFreeBlocks", "m_nUseRY="+m_nUseRY+",freeBlocks="+freeBlocks+",m_bSemiAutoCurOnly="+m_bSemiAutoCurOnly+",IsEnough="+IsEnough(/*freeBlocksToUse=*/m_nUseRY, /*freeBlocks=*/freeBlocks));
		if (!m_bSemiAutoCurOnly and IsEnough(/*freeBlocksToUse=*/m_nUseRY, /*freeBlocks=*/freeBlocks)) 
			return ZmvSignalType.RY;
		return -1;
	}

	public int GetSpeedLimit(int state, int freeBlocks)
	{
		if (state == ZmvSignalType.RY) return 0;
		return -1;
	}

	public int GetSignalState(int state)
	{
		ZmvSignalInterface signal = m_interface.GetSignal();
		if (state == ZmvSignalType.RY)  return signal.RED;
		return -1;
	}

	public bool ShowInAutoblock(int state)
	{
		return !m_bSemiAutoCurOnly and m_bShowUseArsRY and m_bUseArsRY and state == ZmvSignalType.RY;
	}

	public string GetStateDisplayValue(StringTable ST, int state)
	{
		string r = ST.GetString("signal-state-r");
		string y = ST.GetString("signal-state-y");
		if (state == ZmvSignalType.RY) return r + " + " + y;
		return "";
	}
	//#endregion API
	//#region Editor =================================================================================================
	public string GetUseSignalsContentForEditor(StringTable ST, string allPref)
	{
		if (m_bSemiAutoCurOnly) return "";
		string res = "";
		if (m_bShowUseArsRY and !m_interface.IsAutoblockProp())
		{
			string autoRY;
			if (m_bUseArsRY) autoRY = ST.GetString("signal-mode-on");
			else             autoRY = ST.GetString("signal-mode-off");
			string title = ST.GetString("use-auto-ry");
			res = m_interface.GetPropertyHTML(/*name=*/title, /*value=*/autoRY, /*valueId=*/"autoRY", /*allPref=*/allPref);
		}
		res = res + GetUseRowHTML(ST,/*allPref=*/allPref, /*strId=*/"signal-use-ry", /*nameId=*/"nameRY", /*state=*/ZmvSignalType.RY, /*count=*/m_nUseRY, /*propId=*/"useRY");
		return res;
	}

	public string GetUseOnlyManualSignalsContentForEditor(StringTable ST) 
	{ 
		if (!m_bSemiAutoCurOnly) return "";
		return m_interface.GetUseSignalPropertyHTML(
				/*name=*/ST.GetString("signal-use-ry"),
				/*nameId=*/"nameRY",
				/*isActive=*/m_interface.IsManualLensesStateActive(ZmvSignalType.RY),
				/*value=*/"",
				/*valueId=*/null,
				/*allPref=*/null
			  );
	}

	public int GetLensesStateByPropId(string id)
	{
		if (id == "nameRY") return ZmvSignalType.RY;
		return -1;
	}

	public string GetPropertyType(string id)
	{
		if (id == "useRY") return "int";
		return "";
	}

	public string GetPropertyName(StringTable ST, string id)
	{
		if (id == "useRY") return GetCountPropertyName(ST);
		return "";
	}

	public string GetPropertyValue(string id)
	{
		if (id == "useRY") return (string)m_nUseRY;
		return "";
	}

	public bool SetPropertyValue(string id, int val)
	{
		if (m_bDebug) Print("SetPropertyValue(int)","id="+id+", val="+val);
		
		if (id == "useRY") m_nUseRY = val;
		else return false;

		return true;
	}

	public bool LinkPropertyValue(string id)
	{
		if (id == "autoRY")
		{
			m_bUseArsRY = !m_bUseArsRY;
			return true;
		}		

		return false;
	}

	public void SetPropagatedPropertiesInEditor(Soup soup, Soup savedProps, string par, bool all)
	{
		if (all or par == "useRY")
		{
			savedProps.SetNamedTag("n-use-ry", m_nUseRY);
			m_nUseRY = soup.GetNamedTagAsInt("n-use-ry");
		}
		if (m_bShowUseArsRY and (all or par == "autoRY"))
		{
			savedProps.SetNamedTag("use-ars-ry", m_bUseArsRY);
			m_bUseArsRY = soup.GetNamedTagAsBool("use-ars-ry");
		}
	}

	public void RestorePropertiesInEditor(Soup savedProps)
	{
		if (savedProps.GetIndexForNamedTag("n-use-ry") >= 0) m_nUseRY = savedProps.GetNamedTagAsInt("n-use-ry");
		if (m_bShowUseArsRY and savedProps.GetIndexForNamedTag("use-ars-ry") >= 0)
			m_bUseArsRY = savedProps.GetNamedTagAsBool("use-ars-ry");
	}
	//#endregion Editor
	//#region Properties =============================================================================================
	public void GetProperties(Soup db)
	{
		db.SetNamedTag("n-use-ry", m_nUseRY);
		if (m_bShowUseArsRY) db.SetNamedTag("use-ars-ry", m_bUseArsRY);
	}

	public void SetProperties(Soup db)
	{
		int  useRY = db.GetNamedTagAsInt("n-use-ry", m_nUseRY);
		bool changed = useRY != m_nUseRY;
		//the lenses are absent: the states aren't used
		m_interface.CheckCancelOnChange(changed);

		if (m_bShowUseArsRY) m_bUseArsRY = db.GetNamedTagAsBool("use-ars-ry", false);
	}
	//#endregion Properties
	//#region Init ===================================================================================================
	public void InitLenses(Soup config, Soup[] effects)
	{
		if (m_interface.UseSignalType(ZmvSignalType.RY)) return;

		Soup options = config.GetNamedSoup("extensions");
		bool bR  = m_interface.IsLenseInConfig(/*effects=*/effects, /*lense=*/ZmvLenseType.scR),
			 bY  = m_interface.IsLenseInConfig(/*effects=*/effects, /*lense=*/ZmvLenseType.scY),
			 bYd = m_interface.IsLenseInConfig(/*effects=*/effects, /*lense=*/ZmvLenseType.scYd),
			 bYt = m_interface.IsLenseInConfig(/*effects=*/effects, /*lense=*/ZmvLenseType.scYt),
			 ryt = options.GetNamedTagAsBool("ryt", false),
			 ryd = options.GetNamedTagAsBool("ryd", false);

		if (!bR or !bY) return;

		m_bShowUseArsRY = m_bSemiAutoType;
		ZmvLensesData lenseCur = new ZmvLensesData();
		lenseCur.AddLense(ZmvLenseType.scR);
		if (ryd and bYd)	  lenseCur.AddLense(ZmvLenseType.scYd);
		else if (ryt and bYt) lenseCur.AddLense(ZmvLenseType.scYt);
		else 				  lenseCur.AddLense(ZmvLenseType.scY);
		m_interface.AddSignalType(/*signalType=*/ZmvSignalType.RY, /*data=*/lenseCur);
		if (m_bDebug) Print("InitLenses", "ZmvSignalType.RY");
	}
	//#endregion Init
};
