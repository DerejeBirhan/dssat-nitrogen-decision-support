"""Run with python -m unittest discover -s tests -v."""
import unittest
from pathlib import Path
import numpy as np
import pandas as pd
from src.mcda import read_osu, match_records, summarize, score, sensitivity, normalize, planting_year, default_match_keys
from src.plots import performance, tradeoff, sensitivity_plot, png
import matplotlib.pyplot as plt

class ToolkitTests(unittest.TestCase):
    def setUp(self):
        self.df = read_osu((Path(__file__).parents[1]/"examples"/"synthetic.OSU").read_bytes())
        self.ids = sorted(self.df.TRNO.unique())
        self.matched,self.audit = match_records(self.df,self.ids,default_match_keys(self.df))
        self.summary = summarize(self.matched)

    def test_nonconsecutive_ids_and_names(self):
        self.assertEqual(self.ids,[4,11,18,25,41,73])
        self.assertEqual(len(self.df),120)
        self.assertEqual(self.audit["common_years"],20)
        self.assertIn("High N, 3 splits",self.summary.Scenario.tolist()[4])

    def test_date(self):
        self.assertEqual(planting_year("04060"),2004)
        self.assertEqual(planting_year("1999123"),1999)
        with self.assertRaises(ValueError):
            planting_year("2001366")

    def test_normalization(self):
        np.testing.assert_allclose(normalize([1,2,3]),[0,.5,1])
        np.testing.assert_allclose(normalize([1,2,3],True),[1,.5,0])
        np.testing.assert_allclose(normalize([8,8]),[.5,.5])

    def test_score_equation(self):
        r=score(self.summary,.7,.7,.5)
        self.assertTrue(r.BNMP_Score.between(0,1).all())
        np.testing.assert_allclose(r.BNMP_Score,.5*r.Yield_Index+.5*r.Leaching_Index)
        self.assertEqual(r.iloc[0].TRNO,41)
        self.assertEqual(score(self.summary,1,1,1).iloc[0].TRNO,73)
        self.assertEqual(score(self.summary,1,1,0).iloc[0].TRNO,4)

    def test_missing_year(self):
        x=self.df.copy()
        x.loc[x.TRNO.eq(4)&x.Year.eq(2003),"NLCM"]=np.nan
        m,a=match_records(x,self.ids,["Year"])
        self.assertEqual(a["common_years"],19)
        self.assertEqual(a["missing_response_records"],1)
        self.assertEqual(a["unmatched_valid_records"],5)
        self.assertEqual(len(m),114)

    def test_duplicate(self):
        x=pd.concat([self.df,self.df.iloc[[0]]],ignore_index=True)
        with self.assertRaisesRegex(ValueError,"Duplicate"):
            match_records(x,self.ids,["Year"])

    def test_zero_variance_and_ties(self):
        s=self.summary.copy()
        s["Variance_Yield"]=0
        s["Variance_Leaching"]=0
        s["Mean_Yield"]=50
        s["Mean_Leaching"]=0
        r=score(s)
        np.testing.assert_allclose(r.BNMP_Score,.5)
        self.assertTrue(r.Rank.eq(1).all())
        self.assertTrue(r.Efficiency_Ratio.isna().all())

    def test_multicontext(self):
        x=self.df.copy()
        y=x.copy(); y["WSTA"]="OTHER"; y["HWAH"]+=20
        merged=pd.concat([x,y],ignore_index=True)
        self.assertIn("WSTA",default_match_keys(merged))
        m,a=match_records(merged,self.ids,default_match_keys(merged))
        self.assertEqual(a["common_environment_seasons"],40)
        self.assertEqual(len(m),240)

    def test_sensitivity_plots(self):
        r=score(self.summary)
        s=sensitivity(self.summary,.7,.7)
        self.assertEqual(len(s),126)
        for fig in [performance(r,"BNMP_Score","#90EE90","Score"),tradeoff(r),sensitivity_plot(s)]:
            self.assertTrue(png(fig).startswith(b"\x89PNG"))
            plt.close(fig)

if __name__=="__main__":
    unittest.main()
