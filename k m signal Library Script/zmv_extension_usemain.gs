include "zmv_extension_interface.gs"

// Main routes: G (GR signals) and RY, Y, YG (YGR signals and descendants).
class ZmvExtensionUseMain isclass ZmvExtensionInterface
{
	//#region Fields =================================================================================================
	ZmvExtensionInterface m_extRY;

	bool m_bSemiAutoType;	//Semiauto Signal type
	bool m_bContainsLenseG;
	bool m_bContainsLenseY;			//RY, Y, YG are used
	bool m_bUseYG;			//YG row is shown in the editor
	bool m_bUseRY;			//signal contains lenses for RY
	int  m_nUseGG = 4, m_nUseY = 2, m_nUseYG = 3;	//free blocks needed	
	//#endregion Fields
	//#region Print ==================================================================================================
	string GetDebugPref() { return "ExtUseMain::"; }
	//#endregion Print
	//#region API ====================================================================================================
	public void Configure(bool bSemiAutoType, ZmvExtensionInterface extRY)
	{
		m_bSemiAutoType = bSemiAutoType;
		m_extRY = extRY;
	}

	public int GetFreeBlocksToUse(int state)
	{
		if (state == ZmvSignalType.G) return m_nUseGG;
		if (!m_bContainsLenseY) return -1;
		//if (state == ZmvSignalType.RY) return m_nUseRY;
		if (state == ZmvSignalType.Y)  return m_nUseY;
		if (state == ZmvSignalType.YG) return m_nUseYG;
		if (m_extRY) return m_extRY.GetFreeBlocksToUse(state);
		return -1;
	}

	public int FixMaxFreeBlocks(int max)
	{
		if (max < m_nUseGG) max = m_nUseGG;
		if (max < m_nUseYG) max = m_nUseYG;
		if (max < m_nUseY)  max = m_nUseY;
//		if (max < m_nUseRY) max = m_nUseRY;
		if (m_extRY)
		{
			int res = m_extRY.FixMaxFreeBlocks(max);
			if (res >= 0) return res;
		}		  
		return max;
	}

	// Main route
	public int GetLensesStateByFreeBlocks(int freeBlocks)
	{
		if (IsEnough(/*freeBlocksToUse=*/m_nUseGG, /*freeBlocks=*/freeBlocks)) return ZmvSignalType.G;
		if (IsEnough(/*freeBlocksToUse=*/m_nUseYG, /*freeBlocks=*/freeBlocks)) return ZmvSignalType.YG;
		if (IsEnough(/*freeBlocksToUse=*/m_nUseY,  /*freeBlocks=*/freeBlocks)) return ZmvSignalType.Y;
		//if (IsEnough(/*freeBlocksToUse=*/m_nUseRY, /*freeBlocks=*/freeBlocks)) return ZmvSignalType.RY;
		if (m_extRY) return m_extRY.GetLensesStateByFreeBlocks(freeBlocks);
		return -1;
	}

	public int GetSpeedLimit(int state, int freeBlocks)
	{
		if (state == ZmvSignalType.G)
		{
			if (freeBlocks > m_nUseGG) return 80;
			return 70;
		}
		if (!m_bContainsLenseY) return -1;
		//if (state == ZmvSignalType.RY) return 0;
		if (state == ZmvSignalType.Y)  return 40;
		if (state == ZmvSignalType.YG) return 60;
		if (m_extRY) return m_extRY.GetSpeedLimit(state, freeBlocks);
		return -1;
	}

	public int GetSignalState(int state)
	{
		ZmvSignalInterface signal = m_interface.GetSignal();
		if (state == ZmvSignalType.G)  return signal.GREEN;
		if (!m_bContainsLenseY) return -1;
		if (state == ZmvSignalType.Y or state == ZmvSignalType.YG) return signal.YELLOW;
		if (m_extRY) return m_extRY.GetSignalState(state);
		return -1;
	}

	public bool ShowInAutoblock(int state)
	{
		if (!m_extRY) return false;		
		//return m_bShowUseArsRY and m_bUseArsRY and state == ZmvSignalType.RY;
		return m_extRY.ShowInAutoblock(state);
	}

	public string GetStateDisplayValue(StringTable ST, int state)
	{
		string r = ST.GetString("signal-state-r");
		string y = ST.GetString("signal-state-y");
		string g = ST.GetString("signal-state-g");
		if (state == ZmvSignalType.Off) return ST.GetString("signal-state-off");
		if (state == ZmvSignalType.G) return g;
		if (!m_bContainsLenseY) return "";
		if (state == ZmvSignalType.Y)  return y;
		//if (state == ZmvSignalType.RY) return r + " + " + y;
		if (state == ZmvSignalType.YG) return y + " + " + g;
		if (m_extRY) return m_extRY.GetStateDisplayValue(ST, state);
		return "";
	}
	//#endregion API
	//#region Editor =================================================================================================
	public string GetUseSignalsContentForEditor(StringTable ST, string allPref)
	{
		string res = "";
		
		if (m_bContainsLenseY)
		{
			if (m_extRY) res = m_extRY.GetUseSignalsContentForEditor(ST,/*allPref=*/allPref);
			res = res + GetUseRowHTML(ST,/*allPref=*/allPref, /*strId=*/"signal-use-y",  /*nameId=*/"nameY",  /*state=*/ZmvSignalType.Y,  /*count=*/m_nUseY,  /*propId=*/"useY");
			if (m_bUseYG)
				res = res + GetUseRowHTML(ST,/*allPref=*/allPref, /*strId=*/"signal-use-yg", /*nameId=*/"nameYG", /*state=*/ZmvSignalType.YG, /*count=*/m_nUseYG, /*propId=*/"useYG");
		}

		if (m_bContainsLenseG)
			res = res + GetUseRowHTML(ST,/*allPref=*/allPref, /*strId=*/"signal-use-gg", /*nameId=*/"nameGG", /*state=*/ZmvSignalType.G, /*count=*/m_nUseGG, /*propId=*/"useGG");
		return res;
	}

	public int GetLensesStateByPropId(string id)
	{
		if (id == "nameGG") return ZmvSignalType.G;
		if (id == "nameY")  return ZmvSignalType.Y;
		if (id == "nameYG") return ZmvSignalType.YG;
		if (m_extRY) return m_extRY.GetLensesStateByPropId(id);
		return -1;
	}

	public string GetPropertyType(string id)
	{
		if (id == "useGG" or id == "useRY" or id == "useY" or id == "useYG") return "int";
		if (m_extRY) return m_extRY.GetPropertyType(id);
		return "";
	}

	public string GetPropertyName(StringTable ST, string id)
	{
		if (id == "useGG" or id == "useRY" or id == "useY" or id == "useYG") return GetCountPropertyName(ST);
		if (m_extRY) return m_extRY.GetPropertyName(ST, id);
		return "";
	}

	public string GetPropertyValue(string id)
	{
		if (id == "useGG") return (string)m_nUseGG;
		//if (id == "useRY") return (string)m_nUseRY;
		if (id == "useY")  return (string)m_nUseY;
		if (id == "useYG") return (string)m_nUseYG;
		if (m_extRY) return m_extRY.GetPropertyValue(id);
		return "";
	}

	public bool SetPropertyValue(string id, int val)
	{
		if (m_bDebug) Print("SetPropertyValue(int)","id="+id+", val="+val);
		if (id == "useGG")      m_nUseGG = val;
		//else if (id == "useRY") m_nUseRY = val;
		else if (id == "useY")  m_nUseY  = val;
		else if (id == "useYG") m_nUseYG = val;
		else if (m_extRY and m_extRY.SetPropertyValue(id, val)) return true;
		else return false;
		return true;
	}

	public bool LinkPropertyValue(string id)
	{
		if (m_extRY) return m_extRY.LinkPropertyValue(id);
		//if (id == "autoRY")
		//{
		//	m_bUseArsRY = !m_bUseArsRY;
		//	return true;
		//}
		return false;
	}

	public void SetPropagatedPropertiesInEditor(Soup soup, Soup savedProps, string par, bool all)
	{
		if (all or par == "useGG")
		{
			savedProps.SetNamedTag("n-use-gg", m_nUseGG);
			m_nUseGG = soup.GetNamedTagAsInt("n-use-gg");
		}
		//if (all or par == "useRY")
		//{
		//	savedProps.SetNamedTag("n-use-ry", m_nUseRY);
		//	m_nUseRY = soup.GetNamedTagAsInt("n-use-ry");
		//}
		if (all or par == "useY")
		{
			savedProps.SetNamedTag("n-use-y", m_nUseY);
			m_nUseY = soup.GetNamedTagAsInt("n-use-y");
		}
		if (all or par == "useYG")
		{
			savedProps.SetNamedTag("n-use-yg", m_nUseYG);
			m_nUseYG = soup.GetNamedTagAsInt("n-use-yg");
		}
		//if (m_bShowUseArsRY and (all or par == "autoRY"))
		//{
		//	savedProps.SetNamedTag("use-ars-ry", m_bUseArsRY);
		//	m_bUseArsRY = soup.GetNamedTagAsBool("use-ars-ry");
		//}
		if (m_extRY) m_extRY.SetPropagatedPropertiesInEditor(soup, savedProps, par, all);
	}

	public void RestorePropertiesInEditor(Soup savedProps)
	{
		if (savedProps.GetIndexForNamedTag("n-use-gg") >= 0) m_nUseGG = savedProps.GetNamedTagAsInt("n-use-gg");
		//if (savedProps.GetIndexForNamedTag("n-use-ry") >= 0) m_nUseRY = savedProps.GetNamedTagAsInt("n-use-ry");
		if (savedProps.GetIndexForNamedTag("n-use-y")  >= 0) m_nUseY  = savedProps.GetNamedTagAsInt("n-use-y");
		if (savedProps.GetIndexForNamedTag("n-use-yg") >= 0) m_nUseYG = savedProps.GetNamedTagAsInt("n-use-yg");
		//if (m_bShowUseArsRY and savedProps.GetIndexForNamedTag("use-ars-ry") >= 0)
		//	m_bUseArsRY = savedProps.GetNamedTagAsBool("use-ars-ry");
		if (m_extRY) m_extRY.RestorePropertiesInEditor(savedProps);
	}
	//#endregion Editor
	//#region Properties =============================================================================================
	public void GetProperties(Soup db)
	{
		db.SetNamedTag("n-use-gg", m_nUseGG);
		if (!m_bContainsLenseY) return;
		//db.SetNamedTag("n-use-ry", m_nUseRY);
		db.SetNamedTag("n-use-y",  m_nUseY);
		db.SetNamedTag("n-use-yg", m_nUseYG);
		//if (m_bShowUseArsRY) db.SetNamedTag("use-ars-ry", m_bUseArsRY);
		m_extRY.GetProperties(db);
	}

	public void SetProperties(Soup db)
	{
		int useGG = db.GetNamedTagAsInt("n-use-gg", m_nUseGG);
		bool changed = useGG != m_nUseGG;
		m_nUseGG = useGG;

		if (m_bContainsLenseY)
		{
			//int useRY = db.GetNamedTagAsInt("n-use-ry", m_nUseRY);
			int useY  = db.GetNamedTagAsInt("n-use-y",  m_nUseY);
			int useYG = db.GetNamedTagAsInt("n-use-yg", m_nUseYG);
			changed = changed or useY != m_nUseY or useYG != m_nUseYG;
			//m_nUseRY = useRY;
			m_nUseY  = useY;
			m_nUseYG = useYG;
			//the lenses are absent: the states aren't used
			if (!m_bContainsLenseY) m_nUseY = m_nUseYG = 0;
			m_extRY.SetProperties(db);
		}
		m_interface.CheckCancelOnChange(changed);

		//if (m_bShowUseArsRY) m_bUseArsRY = db.GetNamedTagAsBool("use-ars-ry", false);
	}
	//#endregion Properties
	//#region Init ===================================================================================================
	public void InitLenses(Soup config, Soup[] effects)
	{
		Soup options = config.GetNamedSoup("extensions");
		bool bR  = m_interface.IsLenseInConfig(/*effects=*/effects, /*lense=*/ZmvLenseType.scR),
			 bY  = m_interface.IsLenseInConfig(/*effects=*/effects, /*lense=*/ZmvLenseType.scY),
			 bYd = m_interface.IsLenseInConfig(/*effects=*/effects, /*lense=*/ZmvLenseType.scYd),
			 bG  = m_interface.IsLenseInConfig(/*effects=*/effects, /*lense=*/ZmvLenseType.scG),
			 bYt = m_interface.IsLenseInConfig(/*effects=*/effects, /*lense=*/ZmvLenseType.scYt),
			 ygt = options.GetNamedTagAsBool("ygt", false),
			 ygd = options.GetNamedTagAsBool("ygd", false);

		if (!bG and !bY) Exception(" doesn't contain any of Y or G lenses");

		m_bContainsLenseG = bG;
		m_bContainsLenseY = bY;
		m_bUseYG = bY and bG;

		if (bR and bY and m_extRY)
		{  
			m_extRY.InitLenses(config, effects);
		}

		if (m_bContainsLenseY and !bYd)
		{
			m_nUseYG = 0;
			m_nUseGG = 3;
		}

		ZmvLensesData lenseCur;
		if (bG)
		{
			lenseCur = new ZmvLensesData();
			lenseCur.AddLense(ZmvLenseType.scG);
			m_interface.AddSignalType(/*signalType=*/ZmvSignalType.G, /*data=*/lenseCur);
			if (m_bDebug) Print("InitLenses", "ZmvSignalType.G");
		}

		if (m_bContainsLenseY)
		{
			lenseCur = new ZmvLensesData();
			lenseCur.AddLense(ZmvLenseType.scY);
			m_interface.AddSignalType(/*signalType=*/ZmvSignalType.Y, /*data=*/lenseCur);
			if (m_bDebug) Print("InitLenses", "ZmvSignalType.Y");
		}

		if (m_bUseYG)
		{
			lenseCur = new ZmvLensesData();
			if (ygd and bYd)	  lenseCur.AddLense(ZmvLenseType.scYd);
			else if (ygt and bYt) lenseCur.AddLense(ZmvLenseType.scYt);
			else 				  lenseCur.AddLense(ZmvLenseType.scY);
			lenseCur.AddLense(ZmvLenseType.scG);
			m_interface.AddSignalType(/*signalType=*/ZmvSignalType.YG, /*data=*/lenseCur);
			if (m_bDebug) Print("InitLenses", "ZmvSignalType.YG");
		}
	}
	//#endregion Init
};
