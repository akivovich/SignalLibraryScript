include "zmv_extension_interface.gs"

// Turn routes: YfY (blinking Y + Y) and YY (Y + Y). YfY has the priority.
// RY for the turn routes is taken from ZmvExtensionUseMain.
class ZmvExtensionUseTurn isclass ZmvExtensionInterface
{
	//#region Fields =================================================================================================
	ZmvExtensionInterface m_extRY;

	int  m_nUseYfY = 3, m_nUseYY = 2; //free blocks needed
	//#endregion Fields
	//#region Print ==================================================================================================
	string GetDebugPref() { return "ExtUseTurn::"; }
	//#endregion Print
	//#region API ====================================================================================================
	public void Configure(ZmvExtensionInterface extRY)
	{
		m_extRY = extRY;
	}
	// Not shown YY is not used (0), not shown YfY keeps the default value.
	public int GetFreeBlocksToUse(int state)
	{
		if (state == ZmvSignalType.YfY) return m_nUseYfY;
		if (state == ZmvSignalType.YY)  return m_nUseYY;
		if (m_extRY) return m_extRY.GetFreeBlocksToUse(state);
		return -1;
	}

	public int FixMaxFreeBlocks(int max)
	{
		if (m_extRY) max = m_extRY.FixMaxFreeBlocks(max);
		if (max < m_nUseYfY) max = m_nUseYfY;
		if (max < m_nUseYY)  max = m_nUseYY;		
		return max;
	}

	// Turn route: YfY, YY, then RY (its count is taken from the Main extension)
	public int GetLensesStateByFreeBlocks(int freeBlocks)
	{
		if (IsEnough(/*freeBlocksToUse=*/m_nUseYfY, /*freeBlocks=*/freeBlocks)) return ZmvSignalType.YfY;
		if (IsEnough(/*freeBlocksToUse=*/m_nUseYY,  /*freeBlocks=*/freeBlocks)) return ZmvSignalType.YY;
		
		//int useRY = m_interface.GetFreeBlocksToUse(/*state=*/ZmvSignalType.RY);
		//if (IsEnough(/*freeBlocksToUse=*/useRY, /*freeBlocks=*/freeBlocks)) return ZmvSignalType.RY;
		if (m_extRY) return m_extRY.GetLensesStateByFreeBlocks(freeBlocks);

		return -1;
	}

	public int GetSpeedLimit(int state, int freeBlocks)
	{
		if (state == ZmvSignalType.YfY or state == ZmvSignalType.YY) return 40;
		if (m_extRY) return m_extRY.GetSpeedLimit(state, freeBlocks);
		return -1;
	}

	public int GetSignalState(int state)
	{
		if (state == ZmvSignalType.YfY or state == ZmvSignalType.YY) return m_interface.GetSignal().YELLOW;
		if (m_extRY) return m_extRY.GetSignalState(state);
		return -1;
	}

	public string GetStateDisplayValue(StringTable ST, int state)
	{
		string y = ST.GetString("signal-state-y");
		string blink = ST.GetString("signal-state-blink");
		if (state == ZmvSignalType.YfY) return y + blink + " + " + y;
		if (state == ZmvSignalType.YY)  return y + " + " + y;
		if (m_extRY) return m_extRY.GetStateDisplayValue(ST, state);
		return "";
	}
	//#endregion API
	//#region Editor =================================================================================================
	public string GetUseSignalsContentForEditor(StringTable ST, string allPref)
	{
		string res;
		if (m_extRY) res = m_extRY.GetUseSignalsContentForEditor(ST,/*allPref=*/allPref);
		else		 res = "";
		return res +
			   GetUseRowHTML(ST,/*allPref=*/allPref, /*strId=*/"signal-use-yy", /*nameId=*/"nameYY", /*state=*/ZmvSignalType.YY, /*count=*/m_nUseYY, /*propId=*/"useYY") +
			   GetUseRowHTML(ST,/*allPref=*/allPref, /*strId=*/"signal-use-yfy", /*nameId=*/"nameYfY", /*state=*/ZmvSignalType.YfY, /*count=*/m_nUseYfY, /*propId=*/"useYfY");
	}

	public int GetLensesStateByPropId(string id)
	{
		if (id == "nameYfY") return ZmvSignalType.YfY;
		if (id == "nameYY")  return ZmvSignalType.YY;
		if (m_extRY) return m_extRY.GetLensesStateByPropId(id);
		return -1;
	}

	public string GetPropertyType(string id)
	{
		if (id == "useYfY" or id == "useYY") return "int";
		if (m_extRY) return m_extRY.GetPropertyType(id);
		return "";
	}

	public string GetPropertyName(StringTable ST, string id)
	{
		if (id == "useYfY" or id == "useYY") return GetCountPropertyName(ST);
		if (m_extRY) return m_extRY.GetPropertyName(ST, id);
		return "";
	}

	public string GetPropertyValue(string id)
	{
		if (id == "useYfY") return (string)m_nUseYfY;
		if (id == "useYY")  return (string)m_nUseYY;
		if (m_extRY) return m_extRY.GetPropertyValue(id);
		return "";
	}

	public bool SetPropertyValue(string id, int val)
	{
		if (m_bDebug) Print("SetPropertyValue(int)","id="+id+", val="+val);
		if (id == "useYfY")     m_nUseYfY = val;
		else if (id == "useYY") m_nUseYY  = val;
		else if (m_extRY and m_extRY.SetPropertyValue(id, val)) return true;
		else return false;
		return true;
	}
	public bool LinkPropertyValue(string id)
	{
		if (m_extRY) return m_extRY.LinkPropertyValue(id);
		return false;
	}

	public void SetPropagatedPropertiesInEditor(Soup soup, Soup savedProps, string par, bool all)
	{
		if (all or par == "useYfY")
		{
			savedProps.SetNamedTag("n-use-yfy", m_nUseYfY);
			m_nUseYfY = soup.GetNamedTagAsInt("n-use-yfy");
		}
		if (all or par == "useYY")
		{
			savedProps.SetNamedTag("n-use-yy", m_nUseYY);
			m_nUseYY = soup.GetNamedTagAsInt("n-use-yy");
		}
		if (m_extRY) m_extRY.SetPropagatedPropertiesInEditor(soup, savedProps, par, all);
	}

	public void RestorePropertiesInEditor(Soup savedProps)
	{
		if (savedProps.GetIndexForNamedTag("n-use-yfy") >= 0) m_nUseYfY = savedProps.GetNamedTagAsInt("n-use-yfy");
		if (savedProps.GetIndexForNamedTag("n-use-yy")  >= 0) m_nUseYY  = savedProps.GetNamedTagAsInt("n-use-yy");
		if (m_extRY) m_extRY.RestorePropertiesInEditor(savedProps);
	}
	//#endregion Editor
	//#region Properties =============================================================================================
	public void GetProperties(Soup db)
	{
		db.SetNamedTag("n-use-yfy", m_nUseYfY);
		db.SetNamedTag("n-use-yy",  m_nUseYY);
		if (m_extRY) m_extRY.GetProperties(db);
	}

	public void SetProperties(Soup db)
	{
		int useYfY = db.GetNamedTagAsInt("n-use-yfy", m_nUseYfY);
		int useYY  = db.GetNamedTagAsInt("n-use-yy",  m_nUseYY);
		m_interface.CheckCancelOnChange(useYfY != m_nUseYfY or useYY != m_nUseYY);
		m_nUseYfY = useYfY;
		m_nUseYY  = useYY;
		if (m_extRY) m_extRY.SetProperties(db);
	}
	//#endregion Properties
	//#region Init ===================================================================================================
	public void InitLenses(Soup config, Soup[] effects)
	{
		bool bR  = m_interface.IsLenseInConfig(/*effects=*/effects, /*lense=*/ZmvLenseType.scR),
		     bY  = m_interface.IsLenseInConfig(/*effects=*/effects, /*lense=*/ZmvLenseType.scY),
		 	 bYt = m_interface.IsLenseInConfig(/*effects=*/effects, /*lense=*/ZmvLenseType.scYt),
			 bYf = m_interface.IsLenseInConfig(/*effects=*/effects, /*lense=*/ZmvLenseType.scYf);
		
		if (!bY or !bYt or !bYf) Exception(" doesn't contain any of Y, Yt or Yf lenses");

		if (m_extRY)
			m_extRY.InitLenses(config, effects);

		ZmvLensesData lenseCur;
		lenseCur = new ZmvLensesData();
		lenseCur.AddLense(ZmvLenseType.scY);
		lenseCur.AddLense(ZmvLenseType.scYt);
		m_interface.AddSignalType(/*signalType=*/ZmvSignalType.YY, /*data=*/lenseCur);
		if (m_bDebug) Print("InitLenses", "ZmvSignalType.YY");
		lenseCur = new ZmvLensesData();
		lenseCur.AddLense(ZmvLenseType.scYt);
		lenseCur.AddLense(ZmvLenseType.scYf);
		m_interface.AddSignalType(/*signalType=*/ZmvSignalType.YfY, /*data=*/lenseCur);
		if (m_bDebug) Print("InitLenses", "ZmvSignalType.YfY");
	}
	//#endregion Init
};
